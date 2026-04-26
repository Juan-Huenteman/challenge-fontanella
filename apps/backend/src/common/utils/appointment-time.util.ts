export function isEndAfterStartUtc(start: Date, end: Date): boolean {
  return end.getTime() > start.getTime();
}

/**
 * Solapamiento en UTC: existing.starts < newEnd && existing.ends > newStart
 */
export function intervalsOverlapInUtc(
  existingStart: Date,
  existingEnd: Date,
  newStart: Date,
  newEnd: Date
): boolean {
  return existingStart < newEnd && existingEnd > newStart;
}
