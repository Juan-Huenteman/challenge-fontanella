import { DateTime } from 'luxon';
import type { WorkSchedule } from '../common/utils/work-schedule.util';
import { Appointment } from './entities/appointment.entity';

const HHMM = /^([01]?\d|2[0-3]):[0-5]\d$/;

function parseHhMmToMinutes(s: string): number | null {
  if (!HHMM.test(s)) return null;
  const [h, m] = s.split(':').map((x) => parseInt(x, 10));
  return h * 60 + m;
}

/** Paso de la grilla (min) entre posibles inicios; la ventana se cierra con `durationMin`. */
export const SLOT_GRID_STEP_MIN = 5;

type SlotBuildOpts = { durationMin: number; stepMin: number };

/**
 * Cadenas `YYYY-MM-DDTHH:mm` en reloj de pared de `wallTz` alineadas a workSchedule;
 * inicios espaciados `stepMin` y que dejan al menos `durationMin` minutos hasta el fin de la ventana.
 */
export function buildSlotStartLocals(
  dateYmd: string,
  wallTz: string,
  schedule: WorkSchedule,
  slot: SlotBuildOpts
): string[] {
  const d = DateTime.fromISO(dateYmd, { zone: wallTz });
  if (!d.isValid) return [];
  const { durationMin, stepMin } = slot;
  if (durationMin < 1 || stepMin < 1) return [];
  const dayKey = String(d.weekday);
  const windows = schedule[dayKey] ?? [];
  const out: string[] = [];
  for (const w of windows) {
    if (!w?.start || !w.end) continue;
    const ws = parseHhMmToMinutes(w.start);
    const we = parseHhMmToMinutes(w.end);
    if (ws == null || we == null || we <= ws) continue;
    for (let cur = ws; cur + durationMin <= we; cur += stepMin) {
      const h = Math.floor(cur / 60);
      const mi = cur % 60;
      const t = `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
      const local = `${dateYmd}T${t}`;
      if (DateTime.fromISO(local, { zone: wallTz }).isValid) {
        out.push(local);
      }
    }
  }
  return out;
}

function toUtc(s: string, wallTz: string) {
  return DateTime.fromISO(s, { zone: wallTz });
}

function hasOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

type ApptBlock = Pick<Appointment, 'startsAtUtc' | 'endsAtUtc'> & { statusCode: string };

/**
 * Mantiene slots cuyo [start, +duration) no solape citas con códigos de estado en `blockStatusCodes`
 * (p. ej. `['SCHEDULED']`).
 */
export function filterSlotsAgainstAppointments(
  slotStarts: string[],
  wallTz: string,
  durationMin: number,
  appointments: ApptBlock[],
  blockStatusCodes: string[]
): string[] {
  const busy = appointments.filter((a) => blockStatusCodes.includes(a.statusCode));
  return slotStarts.filter((local) => {
    const sL = toUtc(local, wallTz);
    if (!sL.isValid) return false;
    const eL = sL.plus({ minutes: durationMin });
    const aStart = sL.toJSDate();
    const aEnd = eL.toJSDate();
    for (const a of busy) {
      const b0 = new Date(a.startsAtUtc);
      const b1 = new Date(a.endsAtUtc);
      if (hasOverlap(aStart, aEnd, b0, b1)) {
        return false;
      }
    }
    return true;
  });
}
