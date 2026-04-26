import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1764100000000 implements MigrationInterface {
  name = 'InitSchema1764100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "lawyers" (
        "id" SERIAL NOT NULL,
        "firstName" character varying(120) NOT NULL,
        "lastName" character varying(120) NOT NULL,
        "email" character varying(255) NOT NULL,
        "country" character varying(100) NOT NULL,
        "city" character varying(100) NOT NULL,
        "timezone" character varying(120) NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_9f0e8a5d6c1b" PRIMARY KEY ("id")
      )`
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_lawyer_email" ON "lawyers" ("email")`
    );

    await queryRunner.query(
      `CREATE TYPE "appointment_type_enum" AS ENUM ('PRESENTIAL', 'VIDEO_CALL', 'PHONE')`
    );
    await queryRunner.query(
      `CREATE TYPE "appointment_status_enum" AS ENUM ('SCHEDULED', 'CANCELLED', 'COMPLETED')`
    );

    await queryRunner.query(
      `CREATE TABLE "appointments" (
        "id" SERIAL NOT NULL,
        "lawyerId" integer NOT NULL,
        "clientName" character varying(200) NOT NULL,
        "clientEmail" character varying(255) NOT NULL,
        "type" "appointment_type_enum" NOT NULL,
        "status" "appointment_status_enum" NOT NULL,
        "startsAtUtc" TIMESTAMPTZ NOT NULL,
        "endsAtUtc" TIMESTAMPTZ NOT NULL,
        "notes" text,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_appointments" PRIMARY KEY ("id")
      )`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointments_lawyer" FOREIGN KEY ("lawyerId") REFERENCES "lawyers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_lawyerId" ON "appointments" ("lawyerId")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_startsAtUtc" ON "appointments" ("startsAtUtc")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_endsAtUtc" ON "appointments" ("endsAtUtc")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_status" ON "appointments" ("status")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_conflict_search" ON "appointments" ("lawyerId", "startsAtUtc", "endsAtUtc", "status")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "appointments"`);
    await queryRunner.query(`DROP TABLE "lawyers"`);
    await queryRunner.query(`DROP TYPE "appointment_type_enum"`);
    await queryRunner.query(`DROP TYPE "appointment_status_enum"`);
  }
}
