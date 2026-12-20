import { config } from 'dotenv';
import { resolve, join } from 'path';
import { DataSource, DataSourceOptions } from 'typeorm';

config({ path: resolve(process.cwd(), '../.env') });

const here = import.meta.dirname;

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.POSTGRES_HOST ?? 'localhost',
  port: Number(process.env.POSTGRES_PORT ?? 5432),
  username: process.env.POSTGRES_USER ?? 'postgres',
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB ?? 'app_db',
  entities: [join(here, '..', '**', '*.entity.{ts,js}')],
  migrations: [join(here, 'migrations', '*.{ts,js}')],
  synchronize: false,
};

export default new DataSource(dataSourceOptions);
