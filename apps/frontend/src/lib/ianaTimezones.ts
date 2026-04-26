/**
 * Husos IANA disponibles en el entorno (p. ej. `Intl.supportedValuesOf('timeZone')` en navegadores modernos).
 * Incluido un fallback mínimo si no está soportado.
 */
const FALLBACK_IANA: readonly string[] = [
  'America/Argentina/Buenos_Aires',
  'America/Montevideo',
  'America/Sao_Paulo',
  'America/Santiago',
  'America/Mexico_City',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/Madrid',
  'Europe/London',
  'Europe/Paris',
  'UTC',
] as const;

function sortedUnique(zones: string[]): string[] {
  return Array.from(new Set(zones.map((z) => z.trim()).filter(Boolean))).sort(
    (a, b) => a.localeCompare(b, 'en')
  );
}

/** Lista de identificadores IANA para rellenar un `<select>` (sin tipear el valor). */
export function getIanaTimezoneList(): string[] {
  if (typeof Intl !== 'undefined' && typeof (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf === 'function') {
    try {
      return sortedUnique(Intl.supportedValuesOf('timeZone'));
    } catch {
      // ignore
    }
  }
  return [...FALLBACK_IANA];
}

/**
 * Asegura que el valor actual (p. ej. guardado en DB) aparezca aunque no esté en el catálogo del runtime.
 */
export function ianaListWithValue(current: string | undefined, list: string[]): string[] {
  const t = (current ?? '').trim();
  if (!t || list.includes(t)) return list;
  return sortedUnique([t, ...list]);
}

/** Agrupa por región (primer segmento del IANA) para optgroup en UI. */
export function groupIanaByRegion(zones: string[]): { region: string; zones: string[] }[] {
  const m = new Map<string, string[]>();
  for (const z of zones) {
    const i = z.indexOf('/');
    const region = i === -1 ? 'Otros' : z.slice(0, i);
    if (!m.has(region)) m.set(region, []);
    m.get(region)!.push(z);
  }
  Array.from(m.values()).forEach((arr) =>
    arr.sort((a: string, b: string) => a.localeCompare(b, 'en'))
  );
  return Array.from(m.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([region, zs]) => ({ region, zones: zs }));
}
