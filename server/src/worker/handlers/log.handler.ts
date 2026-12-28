import { Injectable, Logger } from '@nestjs/common';
import { LogPayload } from '../../jobs/dto/handler-payloads.dto.js';
import { HandlerResult, JobHandler } from './job-handler.interface.js';

@Injectable()
export class LogHandler implements JobHandler<LogPayload> {
  private readonly logger = new Logger(LogHandler.name);

  async handle(payload: LogPayload): Promise<HandlerResult> {
    this.logger.log(payload.log);
    return { ok: true };
  }
}
