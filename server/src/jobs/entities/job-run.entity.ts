import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { AbstractEntity } from '../../common/abstract.entity.js';
import { RunStatus } from '../enums/run-status.enum.js';
import { Job } from './job.entity.js';

@Entity('job_run')
@Unique(['jobId', 'scheduledFor'])
@Index('idx_job_runs_pending', ['runAfter'], {
  where: `"run_status" = 'PENDING'`,
})
export class JobRun extends AbstractEntity {
  @Column({ name: 'job_id', type: 'uuid' })
  jobId: string;

  @ManyToOne(() => Job, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_id' })
  job: Job;

  @Column({ name: 'run_after', type: 'timestamptz' })
  runAfter: Date | null;

  @Column({ name: 'scheduled_for', type: 'timestamptz' })
  scheduledFor: Date | null;

  @Column({ name: 'locked_until', type: 'timestamptz', nullable: true })
  lockedUntil: Date | null;

  @Column({
    name: 'run_status',
    type: 'enum',
    enum: RunStatus,
    default: RunStatus.PENDING,
  })
  runStatus: RunStatus;

  @Column({ name: 'attempt_count', type: 'int', default: 0 })
  attemptCount: number;

  @Column({ name: 'last_error', type: 'varchar', nullable: true })
  lastError: string | null;
}
