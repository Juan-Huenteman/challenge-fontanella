# Arquitectura

## Monorepo

- **`apps/backend`**: API NestJS; TypeORM, migraciones, validación con `class-validator`, documentación en Swagger (`/api/docs`).
- **`apps/frontend`**: Next.js (App Router), Tailwind; consume la API con `fetch` y `NEXT_PUBLIC_API_URL` (URL absoluta; CORS en el API hacia el origen del front).

## Backend

- **Controladores y servicios** por dominio: `auth`, `admin`, `lawyers`, `sedes`, `appointments`, `expedientes`, `specialty`.
- **Guard JWT global** con rutas marcadas como `@Public()` (login, registro, `GET /health`).
- **Entidades TypeORM**; citas con `timestamptz` en UTC. Migraciones con `migrationsRun: true` al arranque; la misma lista vive en `app.module` y en `typeorm.datasource.ts` para el CLI.
- **Filtro global de excepciones** e interceptor de trazas/cabecera `X-Request-Id`.
- **Ruta de salud** `GET /health`: respuesta mínima sin base de datos (adecuada para *liveness* en Docker; no sustituye un *readiness* con comprobación de DB si se requiere en producción estricta).

## Autenticación y autorización

- **JWT** (Passport) y cookie `httpOnly` en flujo web.
- **Roles** `USER_ROLE`: restricción de **asociado** a su `lawyerId` en citas y calendario; **usuario** ve sus citas coordinadas; **admin** con alcance ampliado (usuarios, sedes, filtro por abogado en listados).

## Frontend

- **Sesión** en el cliente: tokens/cookies vía módulo de auth; peticiones con `credentials: 'include'`.
- **Calendario** (FullCalendar): carga de citas por rango `from`/`to` + doble clic en evento hacia ficha de cita; listado bajo el mismo módulo con `?tab=list`.
- **Reservas con duración** y franjas desde el endpoint de disponibilidad; horarios alineados al **work schedule** de la **sede** del abogado.

## Docker Compose

- **postgres**: volumen persistente, `healthcheck` con `pg_isready`.
- **backend**: build multi-stage; `healthcheck` HTTP a `http://127.0.0.1:3001/health` (Node embebido en el `CMD` del check).
- **frontend** (Compose): build Next **standalone**; `healthcheck` a `http://127.0.0.1:3000/health`. Depende de **backend** con `condition: service_healthy` para no marcar el front *healthy* antes que la API.

## Observabilidad (opcional)

- OpenTelemetry en el API (`tracing/`); activación según variables de entorno del proyecto.
