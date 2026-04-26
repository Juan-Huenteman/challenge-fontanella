import { isEndAfterStartUtc, intervalsOverlapInUtc } from './appointment-time.util';

describe('isEndAfterStartUtc', () => {
  it('rechaza end <= start', () => {
    const s = new Date('2026-04-10T10:00:00.000Z');
    const e = new Date('2026-04-10T10:00:00.000Z');
    expect(isEndAfterStartUtc(s, e)).toBe(false);
  });

  it('acepta end > start', () => {
    const s = new Date('2026-04-10T10:00:00.000Z');
    const e2 = new Date('2026-04-10T11:00:00.000Z');
    expect(isEndAfterStartUtc(s, e2)).toBe(true);
  });
});

describe('intervalsOverlapInUtc (regla del challenge)', () => {
  it('detecta superposición parcial (startsAt antes de new end y endsAt después de new start)', () => {
    const existingS = new Date('2026-04-10T10:00:00.000Z');
    const existingE = new Date('2026-04-10T12:00:00.000Z');
    const newS = new Date('2026-04-10T11:00:00.000Z');
    const newE = new Date('2026-04-10T13:00:00.000Z');
    expect(
      existingS < newE && existingE > newS
    ).toBe(true);
    expect(intervalsOverlapInUtc(existingS, existingE, newS, newE)).toBe(true);
  });

  it('no superpone cuando termina en el inicio (borde, sin tocar en intervalos abiertos — aquí estricto)', () => {
    const aS = new Date('2026-04-10T10:00:00.000Z');
    const aE = new Date('2026-04-10T11:00:00.000Z');
    const bS = new Date('2026-04-10T11:00:00.000Z');
    const bE = new Date('2026-04-10T12:00:00.000Z');
    expect(intervalsOverlapInUtc(aS, aE, bS, bE)).toBe(false);
  });
});
