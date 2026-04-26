export function shortTimezone(tz: string): string {
  if (!tz) return '';
  const parts = tz.split('/');
  const last = parts[parts.length - 1] ?? tz;
  return last.replace(/_/g, ' ');
}
