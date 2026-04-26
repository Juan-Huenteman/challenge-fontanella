import { MigrationInterface, QueryRunner } from 'typeorm';

export class AppointmentTypeStatusLookups1764900000000 implements MigrationInterface {
  name = 'AppointmentTypeStatusLookups1764900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "appointment_types" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" character varying(64) NOT NULL,
        "label" text,
        "sortOrder" integer NOT NULL DEFAULT 0,
        CONSTRAINT "UQ_appointment_types_code" UNIQUE ("code"),
        CONSTRAINT "PK_appointment_types" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "appointment_statuses" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" character varying(64) NOT NULL,
        "label" text,
        "sortOrder" integer NOT NULL DEFAULT 0,
        CONSTRAINT "UQ_appointment_statuses_code" UNIQUE ("code"),
        CONSTRAINT "PK_appointment_statuses" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `INSERT INTO "appointment_types" ("code", "label", "sortOrder") VALUES
        ('PRESENTIAL', 'Presencial', 0),
        ('VIDEO_CALL', 'Videollamada', 1),
        ('PHONE', 'Teléfono', 2)`
    );
    await queryRunner.query(
      `INSERT INTO "appointment_statuses" ("code", "label", "sortOrder") VALUES
        ('SCHEDULED', 'Programada', 0),
        ('CANCELLED', 'Cancelada', 1),
        ('COMPLETED', 'Completada', 2)`
    );
    await queryRunner.query(`ALTER TABLE "appointments" ADD "typeId" uuid`);
    await queryRunner.query(`ALTER TABLE "appointments" ADD "statusId" uuid`);
    await queryRunner.query(`
      UPDATE "appointments" a
      SET "typeId" = t."id" FROM "appointment_types" t
      WHERE t."code" = a."type"::text
    `);
    await queryRunner.query(`
      UPDATE "appointments" a
      SET "statusId" = s."id" FROM "appointment_statuses" s
      WHERE s."code" = a."status"::text
    `);
    await queryRunner.query(`DROP INDEX "IDX_appointment_status"`);
    await queryRunner.query(`DROP INDEX "IDX_appointment_conflict_search"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "type"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "status"`);
    await queryRunner.query(`DROP TYPE "appointment_type_enum"`);
    await queryRunner.query(`DROP TYPE "appointment_status_enum"`);
    await queryRunner.query(`ALTER TABLE "appointments" ALTER COLUMN "typeId" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "appointments" ALTER COLUMN "statusId" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointments_appointment_type" FOREIGN KEY ("typeId") REFERENCES "appointment_types"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointments_appointment_status" FOREIGN KEY ("statusId") REFERENCES "appointment_statuses"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_statusId" ON "appointments" ("statusId")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_conflict_search" ON "appointments" ("lawyerId", "startsAtUtc", "endsAtUtc", "statusId")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_appointment_conflict_search"`);
    await queryRunner.query(`DROP INDEX "IDX_appointment_statusId"`);
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_appointments_appointment_status"`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_appointments_appointment_type"`
    );
    await queryRunner.query(
      `CREATE TYPE "appointment_type_enum" AS ENUM ('PRESENTIAL', 'VIDEO_CALL', 'PHONE')`
    );
    await queryRunner.query(
      `CREATE TYPE "appointment_status_enum" AS ENUM ('SCHEDULED', 'CANCELLED', 'COMPLETED')`
    );
    await queryRunner.query(`ALTER TABLE "appointments" ADD "type" "appointment_type_enum"`);
    await queryRunner.query(`ALTER TABLE "appointments" ADD "status" "appointment_status_enum"`);
    await queryRunner.query(`
      UPDATE "appointments" a
      SET "type" = t."code"::"appointment_type_enum" FROM "appointment_types" t
      WHERE t."id" = a."typeId"
    `);
    await queryRunner.query(`
      UPDATE "appointments" a
      SET "status" = s."code"::"appointment_status_enum" FROM "appointment_statuses" s
      WHERE s."id" = a."statusId"
    `);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "typeId"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "statusId"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_status" ON "appointments" ("status")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_conflict_search" ON "appointments" ("lawyerId", "startsAtUtc", "endsAtUtc", "status")`
    );
    await queryRunner.query(`ALTER TABLE "appointments" ALTER COLUMN "type" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "appointments" ALTER COLUMN "status" SET NOT NULL`);
    await queryRunner.query(`DROP TABLE "appointment_statuses"`);
    await queryRunner.query(`DROP TABLE "appointment_types"`);
  }
}
