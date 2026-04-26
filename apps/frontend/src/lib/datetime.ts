import { DateTime } from 'luxon';

/**
 * `datetime-local` (sin Z) se interpreta como pared en la IANA del abogado; se devuelve ISO en UTC.
 */
export function localWallToUtcIso(localYmdhm: string, iana: string): string {
  const dt = DateTime.fromISO(localYmdhm, { zone: iana });
  if (!dt.isValid) {
    throw new Error('Fecha u hora inválida en la zona del abogado');
  }
  return dt.toUTC().toISO() as string;
}

export function utcIsoToLocalDisplay(utcIso: string, iana: string, format = 'ff'): string {
  return DateTime.fromISO(utcIso, { zone: 'utc' }).setZone(iana).toFormat(format, { locale: 'es' });
}

export function addMinutesToLocalWall(
  startLocal: string,
  iana: string,
  minutes: number
): { startsAtUtc: string; endsAtUtc: string } {
  const s = DateTime.fromISO(startLocal, { zone: iana });
  if (!s.isValid) throw new Error('Fecha/hora inicio inválida');
  const e = s.plus({ minutes });
  return {
    startsAtUtc: s.toUTC().toISO() as string,
    endsAtUtc: e.toUTC().toISO() as string,
  };
}
