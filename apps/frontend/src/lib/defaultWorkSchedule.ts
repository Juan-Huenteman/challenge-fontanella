import type { WorkSchedule } from './types';

/** Lunes a viernes 9–18 (claves 1–7 = Luxon weekday). */
export const DEFAULT_WORK_SCHEDULE: WorkSchedule = {
  '1': [{ start: '09:00', end: '18:00' }],
  '2': [{ start: '09:00', end: '18:00' }],
  '3': [{ start: '09:00', end: '18:00' }],
  '4': [{ start: '09:00', end: '18:00' }],
  '5': [{ start: '09:00', end: '18:00' }],
  '6': [],
  '7': [],
};
