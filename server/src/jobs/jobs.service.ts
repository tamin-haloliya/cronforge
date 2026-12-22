import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Repository } from 'typeorm';
import { getNextRun } from '../common/utils/get-next-run.util.js';
import { PAYLOAD_DTOS } from './dto/handler-payloads.dto.js';
import { RegisterJobDto } from './dto/register-job.dto.js';
import { Job } from './entities/job.entity.js';
import { HandlerType } from './enums/handler-type.enum.js';
import { ScheduleType } from './enums/schedule-type.enum.js';

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
  ) {}

  async registerJob(dto: RegisterJobDto) {
    let nextRunAt;

    switch (dto.scheduleType) {
      case ScheduleType.ONE_TIME:
        nextRunAt = new Date(dto.runAt);
        break;
      case ScheduleType.CRON:
      case ScheduleType.INTERVAL:
        try {
          nextRunAt = getNextRun({
            scheduleType: dto.scheduleType,
            cronExpr: dto.cronExpr,
            intervalSeconds: dto.intervalSeconds,
          });
        } catch {
          throw new BadRequestException('Invalid cron expression or timezone');
        }
        break;
    }

    const payload = await this.validatePayload(dto.handler, dto.payload);

    const job = this.jobRepo.create({
      name: dto.name,
      handler: dto.handler,
      payload,
      scheduleType: dto.scheduleType,
      cronExpr: dto.cronExpr,
      intervalSeconds: dto.intervalSeconds,
      nextRunAt,
      maxRetries: dto.maxRetries,
    });

    return this.jobRepo.save(job);
  }

  async validatePayload(handler: HandlerType, payload: unknown) {
    const dto = plainToInstance(PAYLOAD_DTOS[handler], payload);
    const error = await validate(dto, {
      forbidNonWhitelisted: true,
      whitelist: true,
    });
    if (error.length) {
      throw new BadRequestException(error);
    }
    return dto;
  }
}
