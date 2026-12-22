import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { HandlerType } from '../enums/handler-type.enum.js';
import { ScheduleType } from '../enums/schedule-type.enum.js';

export class RegisterJobDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsEnum(HandlerType)
  handler: HandlerType;

  @IsObject()
  payload: Record<string, unknown>;

  @IsEnum(ScheduleType)
  scheduleType: ScheduleType;

  @ValidateIf((o) => o.scheduleType === ScheduleType.ONE_TIME)
  runAt: string;

  @ValidateIf((o) => o.scheduleType === ScheduleType.INTERVAL)
  intervalSeconds: number;

  @ValidateIf((o) => o.scheduleType === ScheduleType.CRON)
  cronExpr: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10)
  maxRetries: number;
}
