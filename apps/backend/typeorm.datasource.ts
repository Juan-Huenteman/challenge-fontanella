import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { ENTITIES_GLOB, MIGRATIONS_GLOB } from './src/typeorm-globs';

config();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USER || 'legal',
  password: process.env.DB_PASS || 'legal',
  database: process.env.DB_NAME || 'legal_appointments',
  entities: [ENTITIES_GLOB],
  migrations: [MIGRATIONS_GLOB],
  migrationsTableName: 'typeorm_migrations',
  synchronize: false,
});
