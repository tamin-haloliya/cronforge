import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { JobRun } from '../jobs/entities/job-run.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { HandlerType } from '../jobs/enums/handler-type.enum.js';
import { JobStatus } from '../jobs/enums/job-status.enum.js';
import { RunStatus } from '../jobs/enums/run-status.enum.js';
import { HttpRequestHandler } from './handlers/http-request.handler.js';
import { JobHandler } from './handlers/job-handler.interface.js';
import { LogHandler } from './handlers/log.handler.js';
import { SendEmailHandler } from './handlers/send-email.handler.js';

const LEASE_DURATION_MS = 30 * 1000;
const BATCH_SIZE = 20;

@Injectable()
export class WorkerService {
  private readonly logger = new Logger(WorkerService.name);
  private readonly handlers: Record<HandlerType, JobHandler>;

  constructor(
    private readonly dataSource: DataSource,
    logHandler: LogHandler,
    httpRequestHandler: HttpRequestHandler,
    sendEmailHandler: SendEmailHandler,
  ) {
    this.handlers = {
      [HandlerType.LOG]: logHandler,
      [HandlerType.HTTP_REQUEST]: httpRequestHandler,
      [HandlerType.SEND_EMAIL]: sendEmailHandler,
    };
  }

  @Interval(2000)
  async poll() {
    const runs = await this.claimRuns();
    await Promise.allSettled(runs.map((run) => this.execute(run)));
  }

  private async claimRuns(): Promise<JobRun[]> {
    return this.dataSource.transaction(async (manager) => {
      const now = new Date();
      const runs = await manager
        .getRepository(JobRun)
        .createQueryBuilder('run')
        .innerJoinAndSelect('run.job', 'job')
        .where('run.runStatus = :pending', { pending: RunStatus.PENDING })
        .andWhere('run.runAfter <= :now', { now })
        .orderBy('run.runAfter', 'ASC')
        .limit(BATCH_SIZE)
        .setLock('pessimistic_write', undefined, ['run'])
        .setOnLocked('skip_locked')
        .getMany();

      if (runs.length === 0) {
        return [];
      }

      const lockedUntil = new Date(now.getTime() + LEASE_DURATION_MS);
      for (const run of runs) {
        run.runStatus = RunStatus.RUNNING;
        run.lockedUntil = lockedUntil;
        run.attemptCount += 1;
      }

      return manager.save(runs);
    });
  }

  private async execute(run: JobRun): Promise<void> {
    const { job } = run;
    const handler = this.handlers[job.handler];

    try {
      const result = await handler.handle(job.payload);
      if (result.ok) {
        await this.markSucceeded(run);
      } else {
        await this.markFailed(run, result.error);
      }
    } catch (error) {
      await this.markFailed(run, error);
    }
  }

  private async markSucceeded(run: JobRun): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.update(JobRun, run.id, {
        runStatus: RunStatus.SUCCEED,
        lockedUntil: null,
        lastError: null,
      });

      if (run.job.nextRunAt === null) {
        await manager.update(Job, run.jobId, {
          jobStatus: JobStatus.COMPLETED,
        });
      }
    });
  }

  private async markFailed(run: JobRun, error: unknown): Promise<void> {
    const message = error instanceof Error ? error.message : String(error);
    this.logger.warn(
      `Run ${run.id} (job ${run.jobId}, attempt ${run.attemptCount}/${run.job.maxRetries}) failed: ${message}`,
    );

    const canRetry = run.attemptCount < run.job.maxRetries;

    await this.dataSource.transaction(async (manager) => {
      if (canRetry) {
        const backoffMs = 2 ** run.attemptCount * 1000;
        await manager.update(JobRun, run.id, {
          runStatus: RunStatus.PENDING,
          lockedUntil: null,
          lastError: message,
          runAfter: new Date(Date.now() + backoffMs),
        });
      } else {
        await manager.update(JobRun, run.id, {
          runStatus: RunStatus.FAILED,
          lockedUntil: null,
          lastError: message,
        });

        if (run.job.nextRunAt === null) {
          await manager.update(Job, run.jobId, {
            jobStatus: JobStatus.COMPLETED,
          });
        }
      }
    });
  }
}
