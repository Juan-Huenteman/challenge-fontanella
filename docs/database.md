# Base de datos

## Motor

**PostgreSQL 16** (imagen `postgres:16-alpine` en Docker).

## Entidades principales (resumen)

- **users**: clave **UUID**, email, hash de contraseña, `role` (enum de aplicación), `active`, `preferredTimezone` (IANA), `lawyerId` opcional, timestamps.
- **lawyers**: UUID, datos de contacto, `city`, `country`, `timezone` (IANA), `userId` (opcional), `sedeId` (FK opcional a `sedes`), relación N–N con `specialties` (tabla `lawyer_specialties`).
- **sedes**: UUID, `name`, `address`, `timezone` (IANA), `workSchedule` (JSON: ventanas por día de la semana para validación y generación de franjas), timestamps.
- **appointments**: UUID, `lawyerId`, `clientName`, `clientEmail`, enums `type` (presencial, videollamada, teléfono) y `status` (programada, cancelada, completada), `startsAtUtc` / `endsAtUtc` (`timestamptz`), `notes`, `bookedByUserId` (cliente con cuenta, opcional), `expedienteId` (FK opcional a `expedientes`, `ON DELETE SET NULL`), timestamps.
- **expedientes** y **expediente_actividad**: expediente vinculado a un `user` (cliente) y a varios abogados (tabla de unión `expediente_lawyers`); actividades con autor abogado opcional.
- **specialties**: catálogo; relación con abogados vía `lawyer_specialties`.

## Índices y rendimiento

- En **appointments**: índices por abogado, fechas, estado e índice compuesto acorde a búsquedas de solapamiento y filtros.
- Claves y FK en UUID; restricciones de integridad alineadas a TypeORM (p. ej. cita–expediente–abogado coherente en lógica de servicio, no duplicada en un CHECK genérico).

## Migraciones

- Esquema versionado en `apps/backend/src/migrations/`. `synchronize: false`; el arranque de Nest aplica migraciones pendientes. El mismo conjunto se declara en `typeorm.datasource.ts` para `npm run migration:run` / `revert` fuera del proceso de la app.

## Semilla (seed)

- Script en `src/seed.ts` (o artefacto compilado en contenedor) para cuentas y datos de demostración; no duplica abogados si ya existen (lógica idempotente simple).
