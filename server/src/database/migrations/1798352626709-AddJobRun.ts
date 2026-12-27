import { MigrationInterface, QueryRunner } from "typeorm";

export class AddJobRun1798352626709 implements MigrationInterface {
    name = 'AddJobRun1798352626709'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."job_run_run_status_enum" AS ENUM('PENDING', 'RUNNING', 'SUCCEED', 'FAILED')`);
        await queryRunner.query(`CREATE TABLE "job_run" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "job_id" uuid NOT NULL, "run_after" TIMESTAMP WITH TIME ZONE NOT NULL, "scheduled_for" TIMESTAMP WITH TIME ZONE NOT NULL, "locked_until" TIMESTAMP WITH TIME ZONE, "run_status" "public"."job_run_run_status_enum" NOT NULL DEFAULT 'PENDING', "attempt_count" integer NOT NULL DEFAULT '0', "last_error" character varying, CONSTRAINT "UQ_f2b1dd78cb27d8560ca8f170e46" UNIQUE ("job_id", "scheduled_for"), CONSTRAINT "PK_96fe0b041b8bc157dcec25bd8ef" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_job_runs_pending" ON "job_run"  ("run_after") WHERE "run_status" = 'PENDING'`);
        await queryRunner.query(`ALTER TABLE "job_run" ADD CONSTRAINT "FK_327474b5fb1aa6827f55ce90e6f" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "job_run" DROP CONSTRAINT "FK_327474b5fb1aa6827f55ce90e6f"`);
        await queryRunner.query(`DROP INDEX "public"."idx_job_runs_pending"`);
        await queryRunner.query(`DROP TABLE "job_run"`);
        await queryRunner.query(`DROP TYPE "public"."job_run_run_status_enum"`);
    }

}
