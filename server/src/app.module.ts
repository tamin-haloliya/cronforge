import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { JobsModule } from './jobs/jobs.module.js';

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
        migrations: [import.meta.dirname + '/database/migrations/*.{ts, js}'],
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
    JobsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
