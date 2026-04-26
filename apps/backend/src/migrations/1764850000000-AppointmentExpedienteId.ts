import { MigrationInterface, QueryRunner } from 'typeorm';

export class AppointmentExpedienteId1764850000000 implements MigrationInterface {
  name = 'AppointmentExpedienteId1764850000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "appointments" ADD "expedienteId" uuid`);
    await queryRunner.query(
      `CREATE INDEX "IDX_appointment_expedienteId" ON "appointments" ("expedienteId")`
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_appointments_expediente" FOREIGN KEY ("expedienteId") REFERENCES "expedientes"("id") ON DELETE SET NULL ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_appointments_expediente"`);
    await queryRunner.query(`DROP INDEX "IDX_appointment_expedienteId"`);
    await queryRunner.query(`ALTER TABLE "appointments" DROP COLUMN "expedienteId"`);
  }
}
