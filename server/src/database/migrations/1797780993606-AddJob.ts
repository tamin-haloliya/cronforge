import { MigrationInterface, QueryRunner } from "typeorm";

export class AddJob1797780993606 implements MigrationInterface {
    name = 'AddJob1797780993606'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."jobs_handler_enum" AS ENUM('SEND_EMAIL', 'HTTP_REQUEST', 'LOG')`);
        await queryRunner.query(`CREATE TYPE "public"."jobs_schedule_type_enum" AS ENUM('ONE_TIME', 'INTERVAL', 'CRON')`);
        await queryRunner.query(`CREATE TYPE "public"."jobs_job_status_enum" AS ENUM('ACTIVE', 'PAUSED', 'COMPLETED')`);
        await queryRunner.query(`CREATE TABLE "jobs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying(120) NOT NULL, "handler" "public"."jobs_handler_enum" NOT NULL, "payload" jsonb NOT NULL, "schedule_type" "public"."jobs_schedule_type_enum" NOT NULL DEFAULT 'ONE_TIME', "job_status" "public"."jobs_job_status_enum" NOT NULL DEFAULT 'ACTIVE', "cron_expr" character varying, "interval_seconds" integer, "next_run_at" TIMESTAMP WITH TIME ZONE, "last_run_at" TIMESTAMP WITH TIME ZONE, "max_retries" integer NOT NULL DEFAULT '3', CONSTRAINT "PK_cf0a6c42b72fcc7f7c237def345" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_jobs_active" ON "jobs"  ("next_run_at") WHERE "job_status" = 'ACTIVE'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_jobs_active"`);
        await queryRunner.query(`DROP TABLE "jobs"`);
        await queryRunner.query(`DROP TYPE "public"."jobs_job_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."jobs_schedule_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."jobs_handler_enum"`);
    }

}
