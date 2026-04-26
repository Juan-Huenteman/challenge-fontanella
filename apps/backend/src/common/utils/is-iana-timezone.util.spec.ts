import { isIanaTimezone } from './is-iana-timezone.util';

describe('isIanaTimezone', () => {
  it('acepta zonas IANA conocidas', () => {
    expect(isIanaTimezone('America/Argentina/Buenos_Aires')).toBe(true);
    expect(isIanaTimezone('Europe/Madrid')).toBe(true);
  });

  it('rechaza cadenas inválidas', () => {
    expect(isIanaTimezone('not-a-timezone')).toBe(false);
    expect(isIanaTimezone('')).toBe(false);
  });
});
