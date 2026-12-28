import { Injectable, Logger } from '@nestjs/common';
import { HttpRequestPayload } from '../../jobs/dto/handler-payloads.dto.js';
import { HandlerResult, JobHandler } from './job-handler.interface.js';

@Injectable()
export class HttpRequestHandler implements JobHandler<HttpRequestPayload> {
  private readonly logger = new Logger(HttpRequestHandler.name);

  async handle(payload: HttpRequestPayload): Promise<HandlerResult> {
    const res = await fetch(payload.url, {
      method: payload.method,
      headers: payload.headers,
      signal: payload.timeoutMs
        ? AbortSignal.timeout(payload.timeoutMs)
        : undefined,
    });

    this.logger.log(`${payload.method} ${payload.url} -> ${res.status}`);
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status} from ${payload.url}` };
    }

    return { ok: true };
  }
}
