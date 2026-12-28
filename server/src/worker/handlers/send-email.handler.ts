import { Injectable, Logger } from '@nestjs/common';
import { SendEmailPayload } from '../../jobs/dto/handler-payloads.dto.js';
import { HandlerResult, JobHandler } from './job-handler.interface.js';

@Injectable()
export class SendEmailHandler implements JobHandler<SendEmailPayload> {
  private readonly logger = new Logger(SendEmailHandler.name);

  async handle(payload: SendEmailPayload): Promise<HandlerResult> {
    // Stub: replace with a real email provider when ready
    this.logger.log(`Sending email to ${payload.to}: ${payload.subject}`);
    return { ok: true };
  }
}
