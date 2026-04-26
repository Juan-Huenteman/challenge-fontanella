# Estrategia de zona horaria y horarios

## Almacenamiento

- `appointments.startsAtUtc` y `endsAtUtc` se guardan en **UTC** (`timestamptz`).
- No hay un campo de zona en la cita: el reloj de pared se define por **sede** (preferente) o por **abogado** (`lawyers.timezone` como respaldo) según el flujo (detalle, calendario, validación al crear/actualizar).

## Sedes y ventanas de atención

- Cada **sede** tiene `timezone` (IANA) y un **work schedule** (ventanas `start`/`end` por día de la semana en hora local de esa sede).
- La validación de que una cita en estado *programada* entra en horario y la generación de **franjas disponibles** usan el huso y las ventanas de la sede asignada al abogado.

## Franjas disponibles (API)

- `GET /appointments/available-slots` recibe al menos `lawyerId`, `date` (YYYY-MM-DD) y `durationMinutes` (5–480; por defecto 30 en servidor si no se envía).
- Devuelve inicios en cadena pared `YYYY-MM-DDTHH:mm` en `wallClockTimezone`, filtrando solapes con otras citas `SCHEDULED` del abogado y, si corresponde, del **usuario cliente** (sesión o `clientUserId` en staff).

## Filtro de listados por rango

- `?from&to=YYYY-MM-DD` interpreta días en **UTC** a medianoche hacia días consecutivos (rango de instantes); útil y simple en servidor; en husos lejanos a UTC el “día” visible en un calendario del cliente puede desplazarse ligeramente respecto al “día civil” del abogado (trade-off aceptado en el MVP; ver `tradeoffs.md`).

## Interfaz

- Se usa **Luxon** en front y en helpers del backend para convertir pared (IANA) ↔ UTC y mostrar rótulos de zona.
- **Perfil** del usuario: `preferredTimezone` para resúmenes y comparación con el huso del abogado, sin reemplazar al huso de la sede en la lógica de reserva.
