import * as bcrypt from 'bcrypt';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class LawyerUserId1764400000000 implements MigrationInterface {
  name = 'LawyerUserId1764400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "lawyers" ADD "userId" integer NULL`);
    await queryRunner.query(
      `UPDATE "lawyers" l SET "userId" = u."id" FROM "users" u WHERE u."lawyerId" = l."id"`
    );
    const orphans: { id: number }[] = await queryRunner.query(
      `SELECT "id" FROM "lawyers" WHERE "userId" IS NULL`
    );
    const h = (p: string) => bcrypt.hash(p, 10);
    for (const { id: lid } of orphans) {
      const email = `asociado.seed.${lid}@local.seed`;
      const passwordHash = await h('AsociadoSeed123!');
      const r: { id: number }[] = await queryRunner.query(
        `INSERT INTO "users" ("email", "passwordHash", "role", "active") VALUES ($1, $2, 'ASOCIADO', true) RETURNING "id"`,
        [email, passwordHash]
      );
      const uid = r[0].id;
      await queryRunner.query(`UPDATE "lawyers" SET "userId" = $1 WHERE "id" = $2`, [uid, lid]);
    }
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_user_lawyer"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_lawyer"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "lawyerId"`);
    await queryRunner.query(`ALTER TABLE "lawyers" ALTER COLUMN "userId" SET NOT NULL`);
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_lawyers_userId" ON "lawyers" ("userId")`);
    await queryRunner.query(
      `ALTER TABLE "lawyers" ADD CONSTRAINT "FK_lawyer_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "lawyers" DROP CONSTRAINT "FK_lawyer_user"`);
    await queryRunner.query(`DROP INDEX "UQ_lawyers_userId"`);
    await queryRunner.query(`ALTER TABLE "users" ADD "lawyerId" integer NULL`);
    await queryRunner.query(
      `UPDATE "users" u SET "lawyerId" = l."id" FROM "lawyers" l WHERE l."userId" = u."id"`
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_user_lawyer" FOREIGN KEY ("lawyerId") REFERENCES "lawyers"("id") ON DELETE SET NULL`
    );
    await queryRunner.query(`CREATE INDEX "IDX_user_lawyer" ON "users" ("lawyerId")`);
    await queryRunner.query(`ALTER TABLE "lawyers" DROP COLUMN "userId"`);
  }
}
