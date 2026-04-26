import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Alinea BDs que crecieron sin `typeorm_migrations` o quedaron a medias:
 * añade `expedienteId` si falta, y aplica el paso a tablas de tipo/estado de cita
 * si aún existen columnas `type`/`status` (enum) sin `typeId`/`statusId`.
 */
export class RepairAppointmentsSchemaDrift1765000000000 implements MigrationInterface {
  name = 'RepairAppointmentsSchemaDrift1765000000000';

  private async hasColumn(q: QueryRunner, table: string, column: string): Promise<boolean> {
    const r = (await q.query(
      `SELECT 1 AS ok FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
      [table, column]
    )) as { ok: number }[];
    return r.length > 0;
  }

  private async hasTable(q: QueryRunner, table: string): Promise<boolean> {
    const r = (await q.query(
      `SELECT 1 AS ok FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1`,
      [table]
    )) as { ok: number }[];
    return r.length > 0;
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const exp = await this.hasColumn(queryRunner, 'appointments', 'expedienteId');
    if (!exp) {
      await queryRunner.query(`ALTER TABLE "appointments" ADD "expedienteId" uuid`);
      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "IDX_appointment_expedienteId" ON "appointments" ("expedienteId")`
      );
      await queryRunner.query(
        `DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_appointments_expediente') THEN
            ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointments_expediente" FOREIGN KEY ("expedienteId") REFERENCES "expedientes"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
          END IF;
        END $$;`
      );
    }

    const hasTypeId = await this.hasColumn(queryRunner, 'appointments', 'typeId');
    const hasOldType = await this.hasColumn(queryRunner, 'appointments', 'type');

    if (hasTypeId && !hasOldType) {
      return;
    }

    if (hasTypeId && hasOldType) {
      await queryRunner.query(`DROP INDEX IF EXISTS "IDX_appointment_status"`);
      await queryRunner.query(`DROP INDEX IF EXISTS "IDX_appointment_conflict_search"`);
      await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN IF EXISTS "type"`);
      await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN IF EXISTS "status"`);
      await queryRunner.query(`DROP TYPE IF EXISTS "appointment_type_enum"`);
      await queryRunner.query(`DROP TYPE IF EXISTS "appointment_status_enum"`);
      return;
    }

    if (hasOldType) {
      const tTypes = await this.hasTable(queryRunner, 'appointment_types');
      if (!tTypes) {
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
      }
      await queryRunner.query(
        `INSERT INTO "appointment_types" ("code", "label", "sortOrder") VALUES

        ('PRESENTIAL', 'Presencial', 0),

        ('VIDEO_CALL', 'Videollamada', 1),

        ('PHONE', 'Teléfono', 2)

        ON CONFLICT ("code") DO NOTHING`
      );
      await queryRunner.query(
        `INSERT INTO "appointment_statuses" ("code", "label", "sortOrder") VALUES

        ('SCHEDULED', 'Programada', 0),

        ('CANCELLED', 'Cancelada', 1),

        ('COMPLETED', 'Completada', 2)

        ON CONFLICT ("code") DO NOTHING`
      );

      if (!hasTypeId) {
        await queryRunner.query(`ALTER TABLE "appointments" ADD "typeId" uuid`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD "statusId" uuid`);
      }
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
      await queryRunner.query(`DROP INDEX IF EXISTS "IDX_appointment_status"`);
      await queryRunner.query(`DROP INDEX IF EXISTS "IDX_appointment_conflict_search"`);
      await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "type"`);
      await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "status"`);
      await queryRunner.query(`DROP TYPE IF EXISTS "appointment_type_enum"`);
      await queryRunner.query(`DROP TYPE IF EXISTS "appointment_status_enum"`);
      await queryRunner.query(`ALTER TABLE "appointments" ALTER COLUMN "typeId" SET NOT NULL`);
      await queryRunner.query(`ALTER TABLE "appointments" ALTER COLUMN "statusId" SET NOT NULL`);
      await queryRunner.query(
        `DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_appointments_appointment_type') THEN
            ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointments_appointment_type" FOREIGN KEY ("typeId") REFERENCES "appointment_types"("id") ON DELETE RESTRICT;
          END IF;
        END $$;`
      );
      await queryRunner.query(
        `DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_appointments_appointment_status') THEN
            ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointments_appointment_status" FOREIGN KEY ("statusId") REFERENCES "appointment_statuses"("id") ON DELETE RESTRICT;
          END IF;
        END $$;`
      );
      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "IDX_appointment_statusId" ON "appointments" ("statusId")`
      );
      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "IDX_appointment_conflict_search" ON "appointments" ("lawyerId", "startsAtUtc", "endsAtUtc", "statusId")`
      );
    }
  }

  public async down(): Promise<void> {
    /* reparación no revertible */
  }
}
