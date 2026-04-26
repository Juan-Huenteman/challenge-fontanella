import { DateTime } from 'luxon';
import { BadRequestException } from '@nestjs/common';

export type WorkDayWindow = { start: string; end: string };
/** Claves 1..7 = lunes a domingo (igual que Luxon: weekday) */
export type WorkSchedule = Record<string, WorkDayWindow[] | undefined>;

const HHMM = /^([01]?\d|2[0-3]):[0-5]\d$/;

function parseHhMmToMinutes(s: string): number {
  if (!HHMM.test(s)) {
    throw new BadRequestException(`Horario inválido: se espera HH:mm (24h), recibido ${s}`);
  }
  const [h, m] = s.split(':').map((x) => parseInt(x, 10));
  return h * 60 + m;
}

/**
 * Comprueba que toda la ventana [startUtc, endUtc) caiga en el mismo día local
 * y dentro de al menos un intervalo de la grilla (horario de la sede).
 * Solo aplica a reservas de clientes; abogado/admin no llama a esta validación.
 */
export function assertUtcSlotInWorkSchedule(
  startUtc: Date,
  endUtc: Date,
  ianaZone: string,
  schedule: WorkSchedule
): void {
  const s = DateTime.fromJSDate(startUtc, { zone: 'utc' }).setZone(ianaZone);
  const e = DateTime.fromJSDate(endUtc, { zone: 'utc' }).setZone(ianaZone);
  if (!s.isValid || !e.isValid) {
    throw new BadRequestException('Fechas de cita inválidas');
  }
  if (e <= s) {
    throw new BadRequestException('El fin debe ser posterior al inicio');
  }
  if (s.weekday !== e.weekday || !s.hasSame(e, 'day')) {
    throw new BadRequestException('La cita debe completarse el mismo día en el huso de la sede');
  }
  const dayKey = String(s.weekday);
  const windows = schedule[dayKey];
  if (!windows || !Array.isArray(windows) || windows.length === 0) {
    throw new BadRequestException('No hay horario de atención en la sede para ese día');
  }
  const dayStart = s.startOf('day');
  const startM = s.diff(dayStart, 'minutes').minutes;
  const endM = e.diff(dayStart, 'minutes').minutes;
  if (endM <= startM) {
    throw new BadRequestException('La cita debe quedar en un horario de atención válido');
  }
  for (const w of windows) {
    if (!w || typeof w.start !== 'string' || typeof w.end !== 'string') continue;
    const ws = parseHhMmToMinutes(w.start);
    const we = parseHhMmToMinutes(w.end);
    if (we <= ws) continue;
    if (startM >= ws && endM <= we) {
      return;
    }
  }
  throw new BadRequestException('El horario elegido queda fuera del horario de atención de la sede');
}

export function validateWorkScheduleJson(schedule: WorkSchedule): void {
  for (const k of Object.keys(schedule)) {
    const d = parseInt(k, 10);
    if (k !== String(d) || d < 1 || d > 7) {
      throw new BadRequestException('Claves de workSchedule: solo 1-7 (lunes a domingo)');
    }
    const arr = schedule[k];
    if (arr == null) continue;
    if (!Array.isArray(arr)) {
      throw new BadRequestException('Cada día en workSchedule debe ser un arreglo de ventanas');
    }
    for (const w of arr) {
      if (!w || typeof w !== 'object') {
        throw new BadRequestException('Ventana de horario inválida');
      }
      const a = parseHhMmToMinutes(String(w.start));
      const b = parseHhMmToMinutes(String(w.end));
      if (b <= a) {
        throw new BadRequestException('En cada ventana, el fin debe ser mayor al inicio');
      }
    }
  }
}
