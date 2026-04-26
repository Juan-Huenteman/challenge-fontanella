import { IANAZone } from 'luxon';

export function isIanaTimezone(value: string): boolean {
  if (!value || typeof value !== 'string') {
    return false;
  }
  return IANAZone.isValidZone(value.trim());
}
