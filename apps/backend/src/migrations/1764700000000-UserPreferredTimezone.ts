import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserPreferredTimezone1764700000000 implements MigrationInterface {
  name = 'UserPreferredTimezone1764700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "preferredTimezone" character varying(120) NOT NULL DEFAULT 'America/Argentina/Buenos_Aires'`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "preferredTimezone"`);
  }
}
