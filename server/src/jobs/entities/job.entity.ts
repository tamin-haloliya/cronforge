import { Column, Entity, Index } from 'typeorm';
import { AbstractEntity } from '../../common/abstract.entity.js';
import { HandlerType } from '../enums/handler-type.enum.js';
import { JobStatus } from '../enums/job-status.enum.js';
import { ScheduleType } from '../enums/schedule-type.enum.js';

@Entity('jobs')
@Index('idx_jobs_active', ['nextRunAt'], { where: `"job_status" = 'ACTIVE'` })
export class Job extends AbstractEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'enum', enum: HandlerType })
  handler: HandlerType;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({
    name: 'schedule_type',
    type: 'enum',
    enum: ScheduleType,
    default: ScheduleType.ONE_TIME,
  })
  scheduleType: ScheduleType;

  @Column({
    name: 'job_status',
    type: 'enum',
    enum: JobStatus,
    default: JobStatus.ACTIVE,
  })
  jobStatus: JobStatus;

  @Column({ name: 'cron_expr', type: 'varchar', nullable: true })
  cronExpr: string | null;

  @Column({ name: 'interval_seconds', type: 'int', nullable: true })
  intervalSeconds: number | null;

  @Column({ name: 'next_run_at', type: 'timestamptz', nullable: true })
  nextRunAt: Date | null;

  @Column({ name: 'last_run_at', type: 'timestamptz', nullable: true })
  lastRunAt: Date | null;

  @Column({ name: 'max_retries', type: 'int', default: 3 })
  maxRetries: number;
}
