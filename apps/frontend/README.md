# Frontend (Next.js)

Parte `apps/frontend` del monorepo. La guía de uso, variables y Docker están en el **[README de la raíz](../../README.md)**.

## Variables

- `NEXT_PUBLIC_API_URL`: URL base del API (p. ej. `http://localhost:3001` en desarrollo). Debe ser accesible desde el **navegador**; en Docker con puertos publicados hacia el host, suele ser la misma host:puerto.

## Comprobación de salud

- `GET /health` (App Router) responde `{ "status": "ok" }` para *health checks* y Docker Compose (puerto 3000 en contenedor).

## Comandos

```bash
npm run dev -w apps/frontend
npm run build -w apps/frontend
```

El build de producción usa *output standalone* (ver `Dockerfile` en esta carpeta).
