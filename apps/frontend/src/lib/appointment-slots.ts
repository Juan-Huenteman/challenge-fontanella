import { DateTime } from 'luxon';
import type { Appointment, WorkSchedule } from '@/lib/types';

export const DEFAULT_SLOT_MINUTES = 30;

function parseHhMmToMinutes(s: string): number {
  const [h, m] = s.split(':').map((x) => parseInt(x, 10));
  return h * 60 + m;
}

/**
 * Inicios (pared en `sedeTz`, sin sufijo) `YYYY-MM-DDTHH:mm` alineados a ventanas del workSchedule, cada `stepMin`.
 */
export function buildSlotStartsInWorkSchedule(
  dateYmd: string,
  sedeTz: string,
  schedule: WorkSchedule,
  stepMin: number
): string[] {
  const d = DateTime.fromISO(dateYmd, { zone: sedeTz });
  if (!d.isValid) return [];
  const dayKey = String(d.weekday);
  const windows = schedule[dayKey] ?? [];
  const out: string[] = [];
  for (const w of windows) {
    if (!w?.start || !w?.end) continue;
    let cur = parseHhMmToMinutes(w.start);
    const endM = parseHhMmToMinutes(w.end);
    while (cur + stepMin <= endM) {
      const h = Math.floor(cur / 60);
      const mi = cur % 60;
      const t = `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
      const local = `${dateYmd}T${t}`;
      const check = DateTime.fromISO(local, { zone: sedeTz });
      if (check.isValid) out.push(local);
      cur += stepMin;
    }
  }
  return out;
}

function hasOverlap(
  s: Date,
  e: Date,
  startsAtUtc: string,
  endsAtUtc: string
): boolean {
  const a = new Date(startsAtUtc);
  const b = new Date(endsAtUtc);
  return s < b && a < e;
}

/**
 * Mantiene solo franjas libres (sin solapar otras citas `SCHEDULED`).
 * Para 30 min: fin = inicio + 30m en pared.
 */
export function filterSlotsAgainstAppointments(
  slotStarts: string[],
  wallTz: string,
  slotMinutes: number,
  appointments: Pick<Appointment, 'startsAtUtc' | 'endsAtUtc' | 'status'>[]
): string[] {
  const busy = appointments.filter((a) => a.status === 'SCHEDULED');
  return slotStarts.filter((local) => {
    const sL = DateTime.fromISO(local, { zone: wallTz });
    if (!sL.isValid) return false;
    const eL = sL.plus({ minutes: slotMinutes });
    const s = sL.toUTC().toJSDate();
    const e = eL.toUTC().toJSDate();
    for (const a of busy) {
      if (hasOverlap(s, e, a.startsAtUtc, a.endsAtUtc)) return false;
    }
    return true;
  });
}
