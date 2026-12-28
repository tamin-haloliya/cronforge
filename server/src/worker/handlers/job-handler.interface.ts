export type HandlerResult = { ok: true } | { ok: false; error: string };

export interface JobHandler<TPayload = unknown> {
  handle(payload: TPayload): Promise<HandlerResult>;
}
