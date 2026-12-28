import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { JobRun } from '../jobs/entities/job-run.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { HttpRequestHandler } from './handlers/http-request.handler.js';
import { LogHandler } from './handlers/log.handler.js';
import { SendEmailHandler } from './handlers/send-email.handler.js';
import { WorkerService } from './worker.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('POSTGRES_HOST', 'localhost'),
        port: Number(config.get('POSTGRES_PORT', 5432)),
        username: config.get<string>('POSTGRES_USER', 'postgres'),
        password: config.getOrThrow<string>('POSTGRES_PASSWORD'),
        database: config.get<string>('POSTGRES_DB', 'app_db'),
        synchronize: false,
        autoLoadEntities: true,
      }),
      dataSourceFactory: async (options) => {
        const logger = new Logger('TypeORM');
        try {
          const dataSource = await new DataSource(options!).initialize();
          logger.log('PostgreSQL connected successfully');
          return dataSource;
        } catch (error) {
          logger.error(
            'Failed to connect to PostgreSQL',
            error instanceof Error ? error.stack : String(error),
          );
          throw error;
        }
      },
    }),
    TypeOrmModule.forFeature([Job, JobRun]),
    ScheduleModule.forRoot(),
  ],
  providers: [
    WorkerService,
    LogHandler,
    HttpRequestHandler,
    SendEmailHandler,
  ],
})
export class WorkerModule {}
