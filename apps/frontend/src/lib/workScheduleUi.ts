import type { WorkSchedule } from './types';

/** Claves 1–7 = lunes a domingo (weekday Luxon). */
export const WEEKDAY_KEYS = ['1', '2', '3', '4', '5', '6', '7'] as const;
export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

export const WEEKDAY_LABELS: Record<(typeof WEEKDAY_KEYS)[number], string> = {
  '1': 'Lunes',
  '2': 'Martes',
  '3': 'Miércoles',
  '4': 'Jueves',
  '5': 'Viernes',
  '6': 'Sábado',
  '7': 'Domingo',
};

export function padHhMm(t: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return t;
  return `${m[1].padStart(2, '0')}:${m[2]}`;
}

/** Asegura las siete claves; solo usa la primera ventana de cada día en la UI. */
export function cloneWorkSchedule(ws: WorkSchedule): WorkSchedule {
  const out: WorkSchedule = {};
  for (const k of WEEKDAY_KEYS) {
    out[k] = (ws[k] ?? []).map((x) => ({ start: x.start, end: x.end }));
  }
  return out;
}

export function normalizeWorkScheduleForEditor(ws: WorkSchedule | null | undefined): WorkSchedule {
  const out: WorkSchedule = {};
  for (const k of WEEKDAY_KEYS) {
    const w = ws?.[k];
    if (w && w.length > 0 && w[0]) {
      out[k] = [{ start: padHhMm(w[0].start), end: padHhMm(w[0].end) }];
    } else {
      out[k] = [];
    }
  }
  return out;
}

function minutes(t: string): number {
  const p = padHhMm(t).split(':').map((x) => parseInt(x, 10));
  if (p.length !== 2 || Number.isNaN(p[0]) || Number.isNaN(p[1])) return NaN;
  return p[0] * 60 + p[1];
}

export function isWorkScheduleValidForSave(ws: WorkSchedule): { ok: true } | { ok: false; message: string } {
  for (const k of WEEKDAY_KEYS) {
    const w = ws[k];
    if (!w || w.length === 0) continue;
    const win = w[0];
    if (!win) continue;
    const a = minutes(win.start);
    const b = minutes(win.end);
    if (Number.isNaN(a) || Number.isNaN(b)) {
      return { ok: false, message: 'Horas inválidas en ' + (WEEKDAY_LABELS[k] ?? k) };
    }
    if (b <= a) {
      return { ok: false, message: `En ${WEEKDAY_LABELS[k] ?? k}, el fin debe ser mayor al inicio` };
    }
  }
  const hasOne = WEEKDAY_KEYS.some((k) => (ws[k]?.length ?? 0) > 0);
  if (!hasOne) {
    return { ok: false, message: 'Indicá al menos un día con horario de atención' };
  }
  return { ok: true };
}
