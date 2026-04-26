import { MigrationInterface, QueryRunner } from 'typeorm';

const DEFAULT_SCHEDULE = JSON.stringify({
  '1': [{ start: '09:00', end: '18:00' }],
  '2': [{ start: '09:00', end: '18:00' }],
  '3': [{ start: '09:00', end: '18:00' }],
  '4': [{ start: '09:00', end: '18:00' }],
  '5': [{ start: '09:00', end: '18:00' }],
  '6': [],
  '7': [],
});

export class SedesAndLawyerSede1764600000000 implements MigrationInterface {
  name = 'SedesAndLawyerSede1764600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "sedes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying NOT NULL,
        "address" text NOT NULL,
        "timezone" character varying NOT NULL,
        "workSchedule" jsonb NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_sedes" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      INSERT INTO "sedes" ("name", "address", "timezone", "workSchedule")
      VALUES (
        'Estudio central',
        'Dirección por defecto (editar en Sede)',
        'America/Argentina/Buenos_Aires',
        '${DEFAULT_SCHEDULE.replace(/'/g, "''")}'::jsonb
      )
    `);

    await queryRunner.query(`ALTER TABLE "lawyers" ADD "address" text`);
    await queryRunner.query(`ALTER TABLE "lawyers" ADD "sedeId" uuid`);
    await queryRunner.query(`
      UPDATE "lawyers" SET "sedeId" = (SELECT "id" FROM "sedes" LIMIT 1) WHERE "sedeId" IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "lawyers"
      ADD CONSTRAINT "FK_lawyers_sede" FOREIGN KEY ("sedeId") REFERENCES "sedes"("id") ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "lawyers" DROP CONSTRAINT IF EXISTS "FK_lawyers_sede"`);
    await queryRunner.query(`ALTER TABLE "lawyers" DROP COLUMN IF EXISTS "sedeId"`);
    await queryRunner.query(`ALTER TABLE "lawyers" DROP COLUMN IF EXISTS "address"`);
    await queryRunner.query(`DROP TABLE "sedes"`);
  }
}
