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
    const [dueRuns, staleRuns] = await Promise.all([
      this.claimDueJobs(),
      this.recoverStaleRuns(),
    ]);
    const runs = [...dueRuns, ...staleRuns];
    await Promise.allSettled(runs.map((run) => this.execute(run)));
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
        ((job.jobStatus = JobStatus.COMPLETED),
          (job.nextRunAt =
            job.scheduleType == ScheduleType.ONE_TIME
              ? null
              : getNextRun({
                  scheduleType: job.scheduleType,
                  cronExpr: job.cronExpr,
                  intervalSeconds: job.intervalSeconds,
                })));

        return jobRunRepo.create({
          jobId: job.id,
          job,
          scheduledFor,
          runAfter: now,
          lockedUntil: new Date(now.getTime() + 30 * 1000),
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
      const jobs = await manager
        .getRepository(JobRun)
        .createQueryBuilder('run')
        .innerJoinAndSelect('run.job', 'job')
        .where('run.lockedUntil <= :now', { now: new Date() })
        .andWhere('run.runStatus = :status', { status: RunStatus.PENDING })
        .andWhere('run.attemptCount < job.maxRetries')
        .orderBy('run.lockedUntil', 'ASC')
        .limit(20)
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .getMany();

      for (const job of jobs) {
        job.lockedUntil = new Date(Date.now() + 30 * 1000);
        job.attemptCount += 1;
      }

      return manager.save(jobs);
    });
  }

  private async execute(run: JobRun) {
    const { job } = run;
    console.log(
      run.id,
      run.attemptCount,
      job.handler,
      job.jobStatus,
      job.nextRunAt,
      job.lastRunAt,
      job.payload,
    );
  }
}
