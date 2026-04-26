import { join } from 'path';

/** `src/migrations/NNNN-*.ts` (CLI y runtime) */
export const MIGRATIONS_GLOB = join(__dirname, 'migrations', '[0-9]*-*.{ts,js}');

/** Todos los `*.entity.ts` bajo `src` */
export const ENTITIES_GLOB = join(__dirname, '**', '*.entity.{ts,js}');
