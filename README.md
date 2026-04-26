# Legal Appointments

Monorepo de **citas legales** entre clientes y abogados: calendario, reservas con horario de **sede** (IANA + ventanas semanales), **expedientes** y perfiles con zona horaria preferida. Las fechas de cita se almacenan en **UTC** y se interpretan en el huso de la sede o del abogado al mostrarse o validarse.

## Stack

| Parte        | Tecnología |
|-------------|------------|
| Estructura  | npm workspaces |
| API         | NestJS 10, TypeORM, class-validator, Luxon, Swagger, OpenTelemetry (opcional) |
| Frontend     | Next.js 14 (App Router), Tailwind, Luxon, FullCalendar |
| Base de datos | PostgreSQL 16 |
| Contenedores | Docker Compose |

## Cómo levantar con Docker

Requisitos: Docker y Docker Compose.

```bash
docker compose up --build
```

- **Postgres** (`localhost:5432`): usuario / contraseña / base: `legal` / `legal` / `legal_appointments` (sólo desarrollo; cambiar en producción).
- **API** `http://localhost:3001` — documentación: `http://localhost:3001/api/docs`
- **Frontend** `http://localhost:3000` — en la imagen se define `NEXT_PUBLIC_API_URL` apuntando a la API (desde el navegador, `http://localhost:3001`).

**Healthchecks (Compose):** el servicio `postgres` usa `pg_isready`. `backend` y `frontend` marcan *healthy* cuando responden `200` en `GET /health` (misma ruta, cada uno en su puerto). `frontend` espera a `backend: service_healthy`. Orden: Postgres → API → front.

Carga de datos de ejemplo (tras el primer arranque):

```bash
docker compose run --rm backend node dist/src/seed.js
```

(Seed idempotente si ya hay abogados creados.)

## Desarrollo local (Node en la máquina)

1. **Base:** PostgreSQL accesible; variables alineadas con `apps/backend/.env.example`.
2. **Instalación** (raíz del repo): `npm install`
3. **Backend:** `npm run dev:backend` (por defecto puerto 3001; migraciones al arranque vía `migrationsRun`).
4. **Frontend:** copiar `apps/frontend/.env.example` → `NEXT_PUBLIC_API_URL=http://localhost:3001`, luego `npm run dev:frontend`.

**Migraciones por CLI (alternativa al arranque de Nest):** `cd apps/backend && npm run migration:run` (usa `typeorm.datasource.ts`).

**Seed en desarrollo:** `npm run seed:backend:dev` o, tras compilar, `npm run seed:backend`.

## Autenticación y roles

- La API expone `POST /auth/login` y `POST /auth/register` (públicos) y exige autenticación en el resto con **JWT** (p. ej. encabezado `Authorization: Bearer <token>` en Swagger) o, en el navegador, **cookie** `httpOnly` `access_token` con `fetch(..., { credentials: 'include' })`.
- `GET /auth/me` y `PATCH /auth/profile` requieren sesión.
- **Roles:** `ADMIN`, `ASOCIADO` (abogado vinculado a un `lawyerId`), `USUARIO` (cliente). El alcance de listados y acciones (citas, expedientes, sedes) depende del rol; ver Swagger y [docs/architecture.md](docs/architecture.md).

Usuario de prueba (tras seed, si aplica): `admin@legal.local` / `Admin123!` (sólo desarrollo).

## Endpoints y funcionalidad (resumen)

- **Autenticación y perfil:** `auth/*`
- **Abogados y especialidades:** `lawyers`, `lawyers/with-user`, `specialties`
- **Sedes:** `sedes` (CRUD admin; huso IANA y `workSchedule` semanal)
- **Citas:** `GET/POST /appointments`, `GET/PATCH/DELETE /appointments/:id`, `PATCH /appointments/:id/status`
- **Franjas libres:** `GET /appointments/available-slots?lawyerId&date&durationMinutes[&clientUserId]` — calcula inicios (pared en huso de sede) de duración configurable sin solapar citas `SCHEDULED` del abogado y, si aplica, del cliente.
- **Expedientes:** `expedientes`, actividades, listado de clientes para asignación
- **Salud (sin auth):** `GET /health` → `{ "status": "ok" }` (orquestación y monitorización)

Detalle de rutas: **Swagger** en `/api/docs` (puerto de la API).

## Web (rutas útiles)

- Calendario y listado de citas: `/calendario` (parámetro `?tab=list` para el listado).
- Detalle y edición de cita: `/citas/[id]`.
- Expedientes, abogados, admin de usuarios/sedes según menú (según rol).

Ruta pública de comprobación: `GET /health` en el front (JSON `{ "status": "ok" }`).

## Pruebas

```bash
npm run test:backend
```

## Documentación

| Archivo | Contenido |
|---------|-----------|
| [docs/architecture.md](docs/architecture.md) | Módulos, autenticación, Docker, flujo de despliegue |
| [docs/database.md](docs/database.md) | Entidades, relaciones, migraciones |
| [docs/timezone-strategy.md](docs/timezone-strategy.md) | UTC, IANA, sede y reservas |
| [docs/tradeoffs.md](docs/tradeoffs.md) | Supuestos y límites del diseño |

## Licencia

Código de ejemplo para un challenge; la licencia la define el repositorio del hiring.
