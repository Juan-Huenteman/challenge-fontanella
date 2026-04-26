import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Pasa claves primarias y foráneas a UUID (imprevisibles) y añade expedientes + actividades.
 * Requiere que las migraciones anteriores (17641–17644) se hayan aplicado.
 */
export class UuidPksAndExpedientes1764500000000 implements MigrationInterface {
  name = 'UuidPksAndExpedientes1764500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    // ——— Quitar FKs e índices que usan columnas a migrar
    await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT IF EXISTS "FK_appointments_lawyer"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT IF EXISTS "FK_appointment_user"`);
    await queryRunner.query(`ALTER TABLE "lawyer_specialties" DROP CONSTRAINT IF EXISTS "FK_law_spec_law"`);
    await queryRunner.query(`ALTER TABLE "lawyer_specialties" DROP CONSTRAINT IF EXISTS "FK_law_spec_spec"`);
    await queryRunner.query(`ALTER TABLE "lawyers" DROP CONSTRAINT IF EXISTS "FK_lawyer_user"`);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_appointment_lawyerId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_appointment_bookedBy"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_appointment_conflict_search"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_lawyers_userId"`);
    await queryRunner.query(`ALTER TABLE "lawyer_specialties" DROP CONSTRAINT IF EXISTS "PK_lawyer_specialties"`);

    // ——— UUID auxiliares
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "id_u" uuid NOT NULL DEFAULT gen_random_uuid()`
    );
    await queryRunner.query(
      `ALTER TABLE "specialties" ADD COLUMN "id_u" uuid NOT NULL DEFAULT gen_random_uuid()`
    );
    await queryRunner.query(
      `ALTER TABLE "lawyers" ADD COLUMN "id_u" uuid NOT NULL DEFAULT gen_random_uuid()`
    );
    await queryRunner.query(`ALTER TABLE "lawyers" ADD COLUMN "userId_u" uuid`);
    await queryRunner.query(
      `UPDATE "lawyers" l SET "userId_u" = u."id_u" FROM "users" u WHERE u."id" = l."userId"`
    );
    await queryRunner.query(`ALTER TABLE "lawyers" ALTER COLUMN "userId_u" SET NOT NULL`);

    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" ADD COLUMN "lawyerId_u" uuid`
    );
    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" ADD COLUMN "specialtyId_u" uuid`
    );
    await queryRunner.query(
      `UPDATE "lawyer_specialties" ls SET "lawyerId_u" = l."id_u" FROM "lawyers" l WHERE l."id" = ls."lawyerId"`
    );
    await queryRunner.query(
      `UPDATE "lawyer_specialties" ls SET "specialtyId_u" = s."id_u" FROM "specialties" s WHERE s."id" = ls."specialtyId"`
    );
    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" ALTER COLUMN "lawyerId_u" SET NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" ALTER COLUMN "specialtyId_u" SET NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD COLUMN "id_u" uuid NOT NULL DEFAULT gen_random_uuid()`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD COLUMN "lawyerId_u" uuid`
    );
    await queryRunner.query(
      `UPDATE "appointments" a SET "lawyerId_u" = l."id_u" FROM "lawyers" l WHERE l."id" = a."lawyerId"`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ALTER COLUMN "lawyerId_u" SET NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD COLUMN "bookedByUserId_u" uuid`
    );
    await queryRunner.query(
      `UPDATE "appointments" a SET "bookedByUserId_u" = u."id_u" FROM "users" u WHERE u."id" = a."bookedByUserId" AND a."bookedByUserId" IS NOT NULL`
    );

    // ——— Eliminar columnas int y poner UUID como definitivas
    await queryRunner.query(`ALTER TABLE "lawyer_specialties" DROP COLUMN "lawyerId"`);
    await queryRunner.query(`ALTER TABLE "lawyer_specialties" DROP COLUMN "specialtyId"`);
    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" RENAME COLUMN "lawyerId_u" TO "lawyerId"`
    );
    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" RENAME COLUMN "specialtyId_u" TO "specialtyId"`
    );
    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" ADD CONSTRAINT "PK_lawyer_specialties" PRIMARY KEY ("lawyerId", "specialtyId")`
    );

    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "PK_users"`
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "id"`);
    await queryRunner.query(`ALTER TABLE "users" RENAME COLUMN "id_u" TO "id"`);
    await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "PK_users" PRIMARY KEY ("id")`);

    await queryRunner.query(
      `ALTER TABLE "lawyers" DROP CONSTRAINT "PK_9f0e8a5d6c1b"`
    );
    await queryRunner.query(`ALTER TABLE "lawyers" DROP COLUMN "id"`);
    await queryRunner.query(`ALTER TABLE "lawyers" DROP COLUMN "userId"`);
    await queryRunner.query(`ALTER TABLE "lawyers" RENAME COLUMN "id_u" TO "id"`);
    await queryRunner.query(`ALTER TABLE "lawyers" RENAME COLUMN "userId_u" TO "userId"`);
    await queryRunner.query(`ALTER TABLE "lawyers" ADD CONSTRAINT "PK_lawyers" PRIMARY KEY ("id")`);

    await queryRunner.query(
      `ALTER TABLE "specialties" DROP CONSTRAINT "PK_specialties"`
    );
    await queryRunner.query(`ALTER TABLE "specialties" DROP COLUMN "id"`);
    await queryRunner.query(`ALTER TABLE "specialties" RENAME COLUMN "id_u" TO "id"`);
    await queryRunner.query(`ALTER TABLE "specialties" ADD CONSTRAINT "PK_specialties" PRIMARY KEY ("id")`);

    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "PK_appointments"`
    );
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "id"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "lawyerId"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "bookedByUserId"`);
    await queryRunner.query(`ALTER TABLE "appointments" RENAME COLUMN "id_u" TO "id"`);
    await queryRunner.query(`ALTER TABLE "appointments" RENAME COLUMN "lawyerId_u" TO "lawyerId"`);
    await queryRunner.query(`ALTER TABLE "appointments" RENAME COLUMN "bookedByUserId_u" TO "bookedByUserId"`);
    await queryRunner.query(`ALTER TABLE "appointments" ADD CONSTRAINT "PK_appointments" PRIMARY KEY ("id")`);

    // ——— Recrear FKs
    await queryRunner.query(
      `ALTER TABLE "lawyers" ADD CONSTRAINT "FK_lawyer_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_lawyers_userId" ON "lawyers" ("userId")`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointments_lawyer" FOREIGN KEY ("lawyerId") REFERENCES "lawyers"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointment_user" FOREIGN KEY ("bookedByUserId") REFERENCES "users"("id") ON DELETE SET NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" ADD CONSTRAINT "FK_law_spec_law" FOREIGN KEY ("lawyerId") REFERENCES "lawyers"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `ALTER TABLE "lawyer_specialties" ADD CONSTRAINT "FK_law_spec_spec" FOREIGN KEY ("specialtyId") REFERENCES "specialties"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_lawyerId" ON "appointments" ("lawyerId")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_bookedBy" ON "appointments" ("bookedByUserId")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_conflict_search" ON "appointments" ("lawyerId", "startsAtUtc", "endsAtUtc", "status")`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_law_spec_spec" ON "lawyer_specialties" ("specialtyId")`
    );

    // ——— Nuevas tablas: expedientes
    await queryRunner.query(`
      CREATE TABLE "expedientes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL,
        "title" character varying(200) NOT NULL,
        "description" text,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_expedientes" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `ALTER TABLE "expedientes" ADD CONSTRAINT "FK_expediente_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_expediente_userId" ON "expedientes" ("userId")`
    );
    await queryRunner.query(`
      CREATE TABLE "expediente_lawyers" (
        "expedienteId" uuid NOT NULL,
        "lawyerId" uuid NOT NULL,
        CONSTRAINT "PK_expediente_lawyers" PRIMARY KEY ("expedienteId", "lawyerId"),
        CONSTRAINT "FK_ex_law_exp" FOREIGN KEY ("expedienteId") REFERENCES "expedientes"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_ex_law_law" FOREIGN KEY ("lawyerId") REFERENCES "lawyers"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_ex_law_law" ON "expediente_lawyers" ("lawyerId")`
    );
    await queryRunner.query(`
      CREATE TABLE "expediente_actividades" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "expedienteId" uuid NOT NULL,
        "authorLawyerId" uuid NOT NULL,
        "body" text NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_expediente_actividades" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `ALTER TABLE "expediente_actividades" ADD CONSTRAINT "FK_ex_act_exp" FOREIGN KEY ("expedienteId") REFERENCES "expedientes"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `ALTER TABLE "expediente_actividades" ADD CONSTRAINT "FK_ex_act_law" FOREIGN KEY ("authorLawyerId") REFERENCES "lawyers"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ex_act_exp" ON "expediente_actividades" ("expedienteId")`
    );
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Irreversible sin mapeo int: no-op
  }
}
