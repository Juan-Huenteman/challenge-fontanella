'use client';

import { useMemo, useState } from 'react';
import { getIanaTimezoneList, groupIanaByRegion, ianaListWithValue } from '@/lib/ianaTimezones';
import { shortTimezone } from '@/lib/tzLabel';

type Props = {
  value: string;
  onChange: (iana: string) => void;
  id?: string;
  disabled?: boolean;
};

/**
 * Selección de huso IANA sin tipeo del identificador: lista completa (runtime) o filtrada.
 */
export function TimeZoneSelect({ value, onChange, id, disabled }: Props) {
  const [filter, setFilter] = useState('');
  const baseList = useMemo(() => getIanaTimezoneList(), []);
  const allZones = useMemo(
    () => ianaListWithValue(value, baseList),
    [value, baseList]
  );

  const { grouped, isFiltered, optionZones } = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) {
      return { grouped: groupIanaByRegion(allZones), isFiltered: false, optionZones: allZones };
    }
    const zones = allZones.filter((z) => z.toLowerCase().includes(f));
    const merged = ianaListWithValue(value, zones);
    return {
      grouped: groupIanaByRegion(merged),
      isFiltered: true,
      optionZones: merged,
    };
  }, [allZones, filter, value]);

  return (
    <div className="space-y-2">
      <div>
        <label className="text-sm text-slate-500" htmlFor={id}>
          Huso (elegir de la lista)
        </label>
        <select
          id={id}
          className="mt-1 max-h-56 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          value={optionZones.includes(value) ? value : optionZones[0] ?? 'UTC'}
          onChange={(e) => onChange(e.target.value)}
          required
          disabled={disabled}
          {...(isFiltered ? { size: 12 as const } : {})}
        >
          {isFiltered
            ? optionZones.map((z) => (
                <option key={z} value={z}>
                  {z} — {shortTimezone(z)}
                </option>
              ))
            : grouped.map((g) => (
                <optgroup key={g.region} label={g.region}>
                  {g.zones.map((z) => (
                    <option key={z} value={z}>
                      {z.replace(new RegExp(`^${g.region}/`), '')} — {shortTimezone(z)}
                    </option>
                  ))}
                </optgroup>
              ))}
        </select>
      </div>
    </div>
  );
}
