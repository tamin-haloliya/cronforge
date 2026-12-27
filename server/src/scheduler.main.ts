import { NestFactory } from '@nestjs/core';
import { SchedulerModule } from './scheduler/scheduler.module.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SchedulerModule);
  app.enableShutdownHooks();
}
await bootstrap();
