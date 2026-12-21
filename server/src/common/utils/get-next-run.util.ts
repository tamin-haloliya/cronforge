import { CronExpressionParser } from 'cron-parser';
import { ScheduleType } from '../../jobs/enums/schedule-type.enum.js';

interface ScheduleConfig {
  scheduleType: ScheduleType;
  intervalSeconds: number | null;
  cronExpr: string | null;
}

export function getNextRun(
  config: ScheduleConfig,
  from = new Date(),
): Date | null {
  switch (config.scheduleType) {
    case ScheduleType.CRON:
      return CronExpressionParser.parse(config.cronExpr!, {
        currentDate: from,
        tz: 'Asia/Kolkata',
      })
        .next()
        .toDate();
    case ScheduleType.INTERVAL:
      return new Date(from.getTime() + config.intervalSeconds! * 1000);
    case ScheduleType.ONE_TIME:
      return null;
  }
}
