import { Injectable } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { getNextRun } from '../common/utils/get-next-run.util.js';
import { JobRun } from '../jobs/entities/job-run.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobStatus } from '../jobs/enums/job-status.enum.js';
import { RunStatus } from '../jobs/enums/run-status.enum.js';
import { ScheduleType } from '../jobs/enums/schedule-type.enum.js';

@Injectable()
export class SchedulerService {
  constructor(private readonly dataSource: DataSource) {}

  @Interval(5000)
  async poll() {
    await Promise.all([this.claimDueJobs(), this.recoverStaleRuns()]);
  }

  private async claimDueJobs() {
    return this.dataSource.transaction(async (manager) => {
      const now = new Date();
      const jobs = await manager
        .getRepository(Job)
        .createQueryBuilder('job')
        .where('job.nextRunAt <= :now', { now })
        .andWhere('job.jobStatus = :status', { status: JobStatus.ACTIVE })
        .orderBy('job.nextRunAt', 'ASC')
        .limit(20)
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .getMany();

      if (jobs.length === 0) {
        return [];
      }

      const jobRunRepo = manager.getRepository(JobRun);
      const jobRuns = jobs.map((job) => {
        const scheduledFor = job.nextRunAt;
        job.lastRunAt = now;
        job.nextRunAt =
          job.scheduleType == ScheduleType.ONE_TIME
            ? null
            : getNextRun({
                scheduleType: job.scheduleType,
                cronExpr: job.cronExpr,
                intervalSeconds: job.intervalSeconds,
              });

        return jobRunRepo.create({
          jobId: job.id,
          job,
          scheduledFor,
          runAfter: now,
          lockedUntil: null,
          runStatus: RunStatus.PENDING,
          attemptCount: 0,
        });
      });

      await manager.save(jobs);
      return jobRunRepo.save(jobRuns);
    });
  }

  private async recoverStaleRuns() {
    return this.dataSource.transaction(async (manager) => {
      const now = new Date();
      const runs = await manager
        .getRepository(JobRun)
        .createQueryBuilder('run')
        .innerJoinAndSelect('run.job', 'job')
        .where('run.lockedUntil <= :now', { now })
        .andWhere('run.runStatus = :status', { status: RunStatus.RUNNING })
        .orderBy('run.lockedUntil', 'ASC')
        .limit(20)
        .setLock('pessimistic_write', undefined, ['run'])
        .setOnLocked('skip_locked')
        .getMany();

      if (runs.length === 0) {
        return [];
      }

      const jobsToComplete: Job[] = [];
      for (const run of runs) {
        run.lockedUntil = null;
        if (run.attemptCount < run.job.maxRetries) {
          run.runStatus = RunStatus.PENDING;
          run.runAfter = now;
        } else {
          run.runStatus = RunStatus.FAILED;
          run.lastError = 'Max retries exceeded after worker lease expired';
          if (run.job.nextRunAt === null) {
            run.job.jobStatus = JobStatus.COMPLETED;
            jobsToComplete.push(run.job);
          }
        }
      }

      if (jobsToComplete.length > 0) {
        await manager.save(jobsToComplete);
      }

      return manager.save(runs);
    });
  }
}
