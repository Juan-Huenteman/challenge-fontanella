'use client';

import {
  WEEKDAY_KEYS,
  WEEKDAY_LABELS,
  padHhMm,
  type WeekdayKey,
} from '@/lib/workScheduleUi';
import type { WorkSchedule } from '@/lib/types';

type Props = {
  value: WorkSchedule;
  onChange: (next: WorkSchedule) => void;
  /** prefijo para ids accesibles */
  namePrefix: string;
};

function firstWindow(ws: WorkSchedule, day: string) {
  const w = ws[day];
  if (w && w[0]) return w[0];
  return { start: '09:00', end: '18:00' };
}

export function WorkScheduleEditor({ value, onChange, namePrefix }: Props) {
  const updateDay = (day: string, part: { open?: boolean; start?: string; end?: string }) => {
    const next: WorkSchedule = { ...value };
    if (part.open === false) {
      next[day] = [];
      onChange(next);
      return;
    }
    if (part.open === true) {
      const d = firstWindow(value, day);
      next[day] = [{ start: padHhMm(d.start), end: padHhMm(d.end) }];
      onChange(next);
      return;
    }
    const cur = firstWindow(value, day);
    const start = part.start != null ? padHhMm(part.start) : cur.start;
    const end = part.end != null ? padHhMm(part.end) : cur.end;
    next[day] = [{ start, end }];
    onChange(next);
  };

  const applyMonFriTemplate = () => {
    const next: WorkSchedule = { ...value };
    const w = firstWindow(value, '1');
    for (const k of ['1', '2', '3', '4', '5'] as const) {
      next[k] = [{ start: padHhMm(w.start), end: padHhMm(w.end) }];
    }
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Activa los días de atención y definí inicio y fin (huso según la zona IANA de la sede).
        </p>
        <button
          type="button"
          onClick={applyMonFriTemplate}
          className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
        >
          Copiar lunes a martes–viernes
        </button>
      </div>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/80">
        {WEEKDAY_KEYS.map((day) => {
          const open = (value[day]?.length ?? 0) > 0;
          const { start, end } = firstWindow(value, day);
          const id = `${namePrefix}-day-${day}`;
          return (
            <li key={day} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4">
              <label className="flex min-w-[10rem] cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="rounded border-slate-300"
                  checked={open}
                  onChange={(e) => updateDay(day, { open: e.target.checked })}
                />
                <span className="font-medium text-slate-800">{WEEKDAY_LABELS[day as WeekdayKey]}</span>
              </label>
              {open && (
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                  <label className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                    <span className="sr-only sm:not-sr-only sm:inline">De</span>
                    <input
                      id={`${id}-start`}
                      type="time"
                      step={300}
                      value={start}
                      onChange={(e) => updateDay(day, { start: e.target.value })}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
                    />
                  </label>
                  <span className="text-slate-400" aria-hidden>
                    —
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                    <span className="sr-only sm:not-sr-only sm:inline">A</span>
                    <input
                      id={`${id}-end`}
                      type="time"
                      step={300}
                      value={end}
                      onChange={(e) => updateDay(day, { end: e.target.value })}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
                    />
                  </label>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
