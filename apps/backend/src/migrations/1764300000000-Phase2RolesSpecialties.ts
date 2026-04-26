import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase2RolesSpecialties1764300000000 implements MigrationInterface {
  name = 'Phase2RolesSpecialties1764300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "specialties" (
        "id" SERIAL NOT NULL,
        "name" character varying(80) NOT NULL,
        CONSTRAINT "PK_specialties" PRIMARY KEY ("id")
      )`
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_specialty_name" ON "specialties" ("name")`
    );

    await queryRunner.query(
      `CREATE TABLE "lawyer_specialties" (
        "lawyerId" integer NOT NULL,
        "specialtyId" integer NOT NULL,
        CONSTRAINT "PK_lawyer_specialties" PRIMARY KEY ("lawyerId", "specialtyId"),
        CONSTRAINT "FK_law_spec_law" FOREIGN KEY ("lawyerId") REFERENCES "lawyers"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_law_spec_spec" FOREIGN KEY ("specialtyId") REFERENCES "specialties"("id") ON DELETE CASCADE
      )`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_law_spec_spec" ON "lawyer_specialties" ("specialtyId")`
    );

    await queryRunner.query(
      `ALTER TABLE "users" ADD "active" boolean NOT NULL DEFAULT true`
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "lawyerId" integer NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_user_lawyer" FOREIGN KEY ("lawyerId") REFERENCES "lawyers"("id") ON DELETE SET NULL`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_user_lawyer" ON "users" ("lawyerId")`
    );

    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "bookedByUserId" integer NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointment_user" FOREIGN KEY ("bookedByUserId") REFERENCES "users"("id") ON DELETE SET NULL`
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_bookedBy" ON "appointments" ("bookedByUserId")`
    );

    await queryRunner.query(`
      INSERT INTO "specialties" ("name") VALUES
        ('Penal'),
        ('Laboral'),
        ('Civil y comercial'),
        ('Familia y sucesiones'),
        ('Inmobiliario'),
        ('Administrativo')
      ON CONFLICT ("name") DO NOTHING
    `);
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'USUARIO'`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_appointment_user"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "bookedByUserId"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_user_lawyer"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "lawyerId"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "active"`);
    await queryRunner.query(`DROP TABLE "lawyer_specialties"`);
    await queryRunner.query(`DROP TABLE "specialties"`);
  }
}
