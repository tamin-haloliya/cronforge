import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getNextRun } from '../common/utils/get-next-run.util.js';
import { HandlerType } from './enums/handler-type.enum.js';
import { ScheduleType } from './enums/schedule-type.enum.js';
import { JobsService } from './jobs.service.js';

// getNextRun has its own logic, so test it separately and fake it here
vi.mock('../common/utils/get-next-run.util.js', () => ({
  getNextRun: vi.fn(),
}));

// A small fake payload DTO: { message: string }
vi.mock('./dto/handler-payloads.dto.js', async () => {
  const { IsString } = await import('class-validator');
  const { HandlerType } = await import('./enums/handler-type.enum.js');
  class TestPayload {
    message!: string;
  }
  IsString()(TestPayload.prototype, 'message');
  return { PAYLOAD_DTOS: { [HandlerType.LOG]: TestPayload } };
});

describe('JobsService', () => {
  const repo = { create: vi.fn(), save: vi.fn() };
  let service: JobsService;

  const makeDto = (overrides: Record<string, unknown> = {}) =>
    ({
      name: 'test job',
      handler: HandlerType.LOG,
      payload: { message: 'hi' },
      scheduleType: ScheduleType.ONE_TIME,
      runAt: '2030-01-01T10:00:00.000Z',
      maxRetries: 3,
      ...overrides,
    }) as any;

  beforeEach(() => {
    vi.resetAllMocks();
    repo.create.mockImplementation((data) => data);
    repo.save.mockImplementation(async (job) => ({ id: '1', ...job }));
    service = new JobsService(repo as any);
  });

  describe('registerJob', () => {
    it('uses runAt for a ONE_TIME job and saves it', async () => {
      const result = await service.registerJob(makeDto());

      expect(getNextRun).not.toHaveBeenCalled();
      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'test job',
          handler: HandlerType.LOG,
          payload: expect.objectContaining({ message: 'hi' }),
          nextRunAt: new Date('2030-01-01T10:00:00.000Z'),
          maxRetries: 3,
        }),
      );
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(result.id).toBe('1');
    });

    it.each([
      [ScheduleType.CRON, { cronExpr: '*/5 * * * *' }],
      [ScheduleType.INTERVAL, { intervalSeconds: 60 }],
    ])('uses getNextRun for %s jobs', async (scheduleType, fields) => {
      const next = new Date('2030-02-01T00:00:00.000Z');
      vi.mocked(getNextRun).mockReturnValue(next);

      await service.registerJob(makeDto({ scheduleType, ...fields }));

      expect(getNextRun).toHaveBeenCalledWith(
        expect.objectContaining({ scheduleType, ...fields }),
      );
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ nextRunAt: next, ...fields }),
      );
    });

    it('throws BadRequestException when getNextRun fails', async () => {
      vi.mocked(getNextRun).mockImplementation(() => {
        throw new Error('bad cron');
      });

      await expect(
        service.registerJob(
          makeDto({ scheduleType: ScheduleType.CRON, cronExpr: 'nope' }),
        ),
      ).rejects.toThrow('Invalid cron expression or timezone');
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('does not save when the payload is invalid', async () => {
      await expect(
        service.registerJob(makeDto({ payload: { message: 123 } })),
      ).rejects.toThrow(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('validatePayload', () => {
    it('returns the DTO for a valid payload', async () => {
      await expect(
        service.validatePayload(HandlerType.LOG, { message: 'hi' }),
      ).resolves.toEqual({ message: 'hi' });
    });

    it.each([
      ['a missing field', {}],
      ['a wrong type', { message: 1 }],
      ['an extra field', { message: 'hi', hack: true }],
    ])('rejects %s', async (_label, payload) => {
      await expect(
        service.validatePayload(HandlerType.LOG, payload),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
