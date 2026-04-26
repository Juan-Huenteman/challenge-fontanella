'use client';

import { DateTime } from 'luxon';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ROUTES, calendarioUrl } from '@/lib/constants/paths';
import { isAdmin, isAsociado, isUser } from '@/lib/roles';
import { addMinutesToLocalWall, utcIsoToLocalDisplay } from '@/lib/datetime';
import { shortTimezone } from '@/lib/tzLabel';
import type { AvailableSlotsReason, Lawyer } from '@/lib/types';

const TYPES = [
  { v: 'PRESENTIAL', label: 'Presencial' },
  { v: 'VIDEO_CALL', label: 'Videollamada' },
  { v: 'PHONE', label: 'Teléfono' },
] as const;

const DUR = [30, 45, 60, 90, 120];
/** Duración de la cita (min) al pedir franjas y al confirmar. */
const BOOK_DUR = [15, 20, 30, 45, 60, 90, 120] as const;

type ClienteOption = { id: string; email: string };

function ymdInZone(iana: string): string {
  return DateTime.now().setZone(iana).toISODate() ?? '';
}

export function NewAppointmentForm() {
  const r = useRouter();
  const sp = useSearchParams();
  const preLawyer = sp.get('lawyerId');
  const preDate = sp.get('date');
  const su = getStoredUser();
  const role = su?.role ?? null;

  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [lawyerDetail, setLawyerDetail] = useState<Lawyer | null>(null);
  const [clientes, setClientes] = useState<ClienteOption[]>([]);
  const [lawyerId, setLawyerId] = useState(preLawyer || '');
  const [clientUserId, setClientUserId] = useState('');
  const [notClient, setNotClient] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [type, setType] = useState('PRESENTIAL');
  /** Modo admin: datetime libre + duración variable */
  const [adminStartLocal, setAdminStartLocal] = useState('');
  /** Modo usuario / asociado: fecha, duración, inicio pared (YYYY-MM-DDTHH:mm) */
  const [dateOnly, setDateOnly] = useState('');
  const [slotValue, setSlotValue] = useState('');
  const [durationMin, setDurationMin] = useState(30);
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsReason, setSlotsReason] = useState<AvailableSlotsReason>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [serverWallTz, setServerWallTz] = useState<string | null>(null);

  const admin = isAdmin(role);
  const asociado = isAsociado(role);
  const usuario = isUser(role);
  const staff = admin || asociado;
  const fixed30 = usuario || asociado;

  const selected = lawyers.find((l) => String(l.id) === String(lawyerId));

  const baseWallTz = useMemo(() => {
    return lawyerDetail?.sede?.timezone?.trim() || selected?.timezone || 'UTC';
  }, [lawyerDetail, selected]);

  const wallTz = useMemo(() => {
    if (fixed30 && serverWallTz) return serverWallTz;
    return baseWallTz;
  }, [fixed30, serverWallTz, baseWallTz]);

  const fromProfile = su?.preferredTimezone?.trim();
  const fromBrowser =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC';
  const viewerTz = fromProfile && fromProfile.length > 0 ? fromProfile : fromBrowser;

  useEffect(() => {
    void api.lawyers.list().then((list) => {
      setLawyers(list);
      if (su != null && isAsociado(su.role) && su.lawyerId) {
        setLawyerId(String(su.lawyerId));
      }
    });
  }, [su]);

  useEffect(() => {
    if (!staff) return;
    void api.expedientes
      .listClientes()
      .then((list) => setClientes(list))
      .catch(() => setClientes([]));
  }, [staff]);

  useEffect(() => {
    if (!lawyerId) {
      setLawyerDetail(null);
      return;
    }
    let c = true;
    void api.lawyers.get(lawyerId).then((d) => {
      if (c) setLawyerDetail(d);
    });
    return () => {
      c = false;
    };
  }, [lawyerId]);

  useEffect(() => {
    if (!fixed30 || !lawyerId || !dateOnly || !/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {
      setAvailableSlots([]);
      setSlotsReason(null);
      setServerWallTz(null);
      return;
    }
    let c = true;
    setLoadingSlots(true);
    const clientUserIdParam = staff && !notClient && clientUserId ? clientUserId : undefined;
    void api.appointments
      .availableSlots({ lawyerId, date: dateOnly, clientUserId: clientUserIdParam, durationMinutes: durationMin })
      .then((res) => {
        if (!c) return;
        setAvailableSlots(res.slots);
        setSlotsReason(res.reason);
        setServerWallTz(res.wallClockTimezone);
      })
      .catch(() => {
        if (!c) return;
        setAvailableSlots([]);
        setSlotsReason(null);
        setServerWallTz(null);
      })
      .finally(() => {
        if (c) setLoadingSlots(false);
      });
    return () => {
      c = false;
    };
  }, [lawyerId, dateOnly, durationMin, fixed30, staff, notClient, clientUserId]);

  useEffect(() => {
    if (!selected || !fixed30) return;
    if (dateOnly) return;
    const ymd = preDate && /^\d{4}-\d{2}-\d{2}$/.test(preDate) ? preDate : ymdInZone(baseWallTz);
    setDateOnly(ymd);
  }, [preDate, selected, baseWallTz, fixed30, dateOnly]);

  useEffect(() => {
    if (!fixed30 || !dateOnly) return;
    if (availableSlots.length === 0) {
      if (slotValue) setSlotValue('');
      return;
    }
    if (!availableSlots.includes(slotValue)) {
      setSlotValue(availableSlots[0] ?? '');
    }
  }, [availableSlots, fixed30, dateOnly, slotValue]);

  const startLocal = useMemo(() => {
    if (fixed30) {
      return slotValue;
    }
    return adminStartLocal;
  }, [fixed30, slotValue, adminStartLocal]);

  const preview = useMemo(() => {
    if (!selected || !startLocal) return null;
    try {
      const dmin = durationMin;
      const { startsAtUtc, endsAtUtc } = addMinutesToLocalWall(
        startLocal,
        wallTz,
        dmin
      );
      const lawTz = selected.timezone;
      const same = lawTz === viewerTz;
      return { startsAtUtc, endsAtUtc, lawTz, viewTz: viewerTz, same };
    } catch {
      return null;
    }
  }, [selected, startLocal, durationMin, wallTz, viewerTz]);

  useEffect(() => {
    if (fixed30 || !preDate || !/^\d{4}-\d{2}-\d{2}$/.test(preDate) || !selected) return;
    setAdminStartLocal(`${preDate}T09:00`);
  }, [preDate, selected, fixed30]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setErr(null);
      if (!selected) {
        setErr('Elegí un abogado');
        return;
      }
      if (!startLocal) {
        setErr('Indicá fecha y hora de inicio');
        return;
      }
      if (fixed30) {
        if (!dateOnly) {
          setErr('Elegí el día');
          return;
        }
        if (slotsReason === 'NO_SEDE') {
          setErr('Falta horario de sede para el abogado. Contactá al estudio.');
          return;
        }
        if (availableSlots.length === 0) {
          if (slotsReason === 'FULL') {
            setErr(
              `Ese día no quedan franjas de ${durationMin} min libres (abogado y, si aplica, el otro calendario).`
            );
          } else if (slotsReason === 'NO_WINDOWS') {
            setErr('Ese día el estudio no atiende o está fuera de horario según la sede.');
          } else {
            setErr(`No hay franjas de ${durationMin} min libres en ese día.`);
          }
          return;
        }
        if (!slotValue || !availableSlots.includes(slotValue)) {
          setErr('Elegí un horario de la lista');
          return;
        }
      }

      const dmin = durationMin;

      let body: Parameters<typeof api.appointments.create>[0];
      if (staff) {
        if (!notClient) {
          if (!clientUserId) {
            setErr('Seleccioná un usuario cliente o marcá "No es cliente" y completá los datos');
            return;
          }
          const { startsAtUtc, endsAtUtc } = addMinutesToLocalWall(
            startLocal,
            wallTz,
            dmin
          );
          body = {
            lawyerId: selected.id,
            type,
            clientUserId,
            startsAtUtc,
            endsAtUtc,
            notes: notes.trim() ? notes.trim() : null,
          };
        } else {
          const name = `${firstName.trim()} ${lastName.trim()}`.trim();
          if (!name || !manualEmail.trim()) {
            setErr('Completá nombre, apellido y email');
            return;
          }
          const { startsAtUtc, endsAtUtc } = addMinutesToLocalWall(
            startLocal,
            wallTz,
            dmin
          );
          body = {
            lawyerId: selected.id,
            type,
            clientName: name,
            clientEmail: manualEmail.trim().toLowerCase(),
            startsAtUtc,
            endsAtUtc,
            notes: notes.trim() ? notes.trim() : null,
          };
        }
      } else if (su != null && usuario) {
        const { startsAtUtc, endsAtUtc } = addMinutesToLocalWall(
          startLocal,
          wallTz,
          dmin
        );
        if (notClient) {
          const name = `${firstName.trim()} ${lastName.trim()}`.trim();
          if (!name || !manualEmail.trim()) {
            setErr('Completá nombre, apellido y email de la persona a contactar');
            return;
          }
          body = {
            lawyerId: selected.id,
            type,
            clientName: name,
            clientEmail: manualEmail.trim().toLowerCase(),
            startsAtUtc,
            endsAtUtc,
            notes: notes.trim() ? notes.trim() : null,
          };
        } else {
          body = {
            lawyerId: selected.id,
            type,
            clientName: su.email,
            clientEmail: su.email,
            startsAtUtc,
            endsAtUtc,
            notes: notes.trim() ? notes.trim() : null,
          };
        }
      } else {
        setErr('Sesión requerida');
        return;
      }

      setLoading(true);
      try {
        await api.appointments.create(body);
        r.push(calendarioUrl({ tab: 'list' }));
        r.refresh();
      } catch (e2) {
        setErr(e2 instanceof Error ? e2.message : 'Error al crear');
      } finally {
        setLoading(false);
      }
    },
    [
      asociado,
      admin,
      availableSlots,
      clientUserId,
      dateOnly,
      durationMin,
      firstName,
      fixed30,
      lastName,
      manualEmail,
      notClient,
      notes,
      r,
      selected,
      slotValue,
      slotsReason,
      staff,
      startLocal,
      su,
      type,
      usuario,
      wallTz,
    ]
  );

  const selectSlotLabel = (v: string) => {
    const a = DateTime.fromISO(v, { zone: wallTz });
    const b = a.plus({ minutes: durationMin });
    if (!a.isValid) return v;
    return `${a.toFormat('HH:mm')} – ${b.toFormat('HH:mm')}`;
  };

  return (
    <form
      onSubmit={onSubmit}
      className="max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-8"
    >
      {err && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {err}
        </p>
      )}

      {staff && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <h3 className="text-sm font-semibold text-slate-800">Persona a contactar</h3>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-slate-300"
              checked={notClient}
              onChange={(e) => {
                setNotClient(e.target.checked);
                if (e.target.checked) {
                  setClientUserId('');
                } else {
                  setFirstName('');
                  setLastName('');
                  setManualEmail('');
                }
              }}
            />
            <span>No es cliente (cargar nombre, apellido y email manualmente)</span>
          </label>
          {!notClient && (
            <div>
              <label className="text-sm font-medium text-slate-700">Usuario cliente en el sistema</label>
              <select
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base"
                value={clientUserId}
                onChange={(e) => setClientUserId(e.target.value)}
                required={!notClient}
              >
                <option value="">Seleccionar usuario…</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.email}
                  </option>
                ))}
              </select>
            </div>
          )}
          {notClient && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-700">Nombre</label>
                <input
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required={notClient}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Apellido</label>
                <input
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required={notClient}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  required={notClient}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {su != null && usuario && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <h3 className="text-sm font-semibold text-slate-800">Persona a contactar</h3>
          <p className="text-sm text-slate-600">Coordina la cita con tu sesión: {su.email}</p>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-slate-300"
              checked={notClient}
              onChange={(e) => {
                setNotClient(e.target.checked);
                if (!e.target.checked) {
                  setFirstName('');
                  setLastName('');
                  setManualEmail('');
                }
              }}
            />
            <span>La cita no es para mí: cargar nombre, apellido y email de otra persona</span>
          </label>
          {notClient && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-700">Nombre</label>
                <input
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Apellido</label>
                <input
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-slate-700">Email de contacto</label>
                <input
                  type="email"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  required
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-800">
          {asociado ? 'Calendario' : 'Abogado'}
        </label>
        <select
          required
          value={lawyerId}
          disabled={asociado}
          onChange={(e) => {
            setLawyerId(e.target.value);
            setSlotValue('');
            if (fixed30) {
              setDateOnly('');
            }
          }}
          className="h-12 w-full rounded-lg border border-slate-300 px-3 text-base disabled:cursor-not-allowed disabled:bg-slate-100"
        >
          <option value="" disabled>
            Seleccionar…
          </option>
          {lawyers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.firstName} {l.lastName} — {l.city} · {shortTimezone(l.timezone)}
            </option>
          ))}
        </select>
        {asociado && (
          <p className="mt-1.5 text-xs text-slate-500">Solo se pueden cargar turnos de tu calendario asignado.</p>
        )}
        {admin && <p className="mt-1.5 text-xs text-slate-500">Podés elegir cualquier abogado del listado.</p>}
        {usuario && <p className="mt-1.5 text-xs text-slate-500">Elegí el abogado con el que coordinás la cita.</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-800">Tipo de contacto</label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="h-12 w-full rounded-lg border border-slate-300 px-3 text-base"
        >
          {TYPES.map((t) => (
            <option key={t.v} value={t.v}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {fixed30 && selected && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-slate-800">Duración, día y hora</h3>
          <p className="mt-1 text-sm text-slate-600">
            Horario de la <strong>sede</strong> ({shortTimezone(wallTz)}). Las franjas se calculan para la duración
            elegida y sin superponerse con otras citas del abogado (y del cliente, si corresponde).
          </p>
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-3 sm:items-end">
            <div className="flex flex-col">
              <label className="mb-1.5 min-h-[1.25rem] text-sm font-medium text-slate-700" htmlFor="cita-duracion">
                Duración (min)
              </label>
              <select
                id="cita-duracion"
                value={durationMin}
                onChange={(e) => {
                  setDurationMin(parseInt(e.target.value, 10));
                  setSlotValue('');
                }}
                className="h-12 w-full rounded-lg border border-slate-300 px-3 text-base"
              >
                {BOOK_DUR.map((d) => (
                  <option key={d} value={d}>
                    {d} min
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col">
              <label className="mb-1.5 min-h-[1.25rem] text-sm font-medium text-slate-700" htmlFor="cita-fecha">
                Día
              </label>
              <input
                id="cita-fecha"
                type="date"
                required
                value={dateOnly}
                onChange={(e) => {
                  setDateOnly(e.target.value);
                  setSlotValue('');
                }}
                className="h-12 w-full rounded-lg border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>
            <div className="flex flex-col">
              <label className="mb-1.5 min-h-[1.25rem] text-sm font-medium text-slate-700" htmlFor="cita-franja">
                Franja horaria
              </label>
              <select
                id="cita-franja"
                required
                value={slotValue}
                onChange={(e) => setSlotValue(e.target.value)}
                className="h-12 w-full rounded-lg border border-slate-300 px-3 text-base"
                disabled={!dateOnly || loadingSlots}
              >
                <option value="">
                  {loadingSlots
                    ? 'Cargando horarios…'
                    : slotsReason === 'NO_SEDE'
                      ? 'Sin horario de sede'
                      : slotsReason === 'NO_WINDOWS'
                        ? 'Sin atención este día (sede)'
                        : slotsReason === 'FULL' || availableSlots.length === 0
                          ? 'No hay franjas libres'
                          : 'Elegir hora…'}
                </option>
                {availableSlots.map((v) => (
                  <option key={v} value={v}>
                    {selectSlotLabel(v)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {slotsReason === 'NO_SEDE' && !loadingSlots && (
            <p className="mt-2 text-sm text-amber-800">
              Este abogado no tiene una sede con horario cargado. No se pueden ofrecer turnos automáticos.
            </p>
          )}
          {slotsReason === 'NO_WINDOWS' && !loadingSlots && (
            <p className="mt-2 text-sm text-slate-600">Ese día no hay ventanas de atención según el horario de la sede.</p>
          )}
          {slotsReason === 'FULL' && !loadingSlots && availableSlots.length === 0 && (
            <p className="mt-2 text-sm text-slate-600">
              Con esa duración no quedan bloques libres: ya hay citas que se pisan (abogado y, si corresponde, el
              cliente elegido).
            </p>
          )}
        </div>
      )}

      {!fixed30 && selected && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-slate-800">Inicio y duración (admin)</h3>
          <p className="mt-1 text-sm text-slate-600">
            Reloj local del abogado: {shortTimezone(wallTz)}. Verificá que encaje con el calendario de la sede.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:items-end">
            <div className="flex flex-col sm:col-span-1">
              <label className="mb-1.5 min-h-[1.25rem] text-sm font-medium text-slate-700" htmlFor="cita-dt">
                Inicio
              </label>
              <input
                id="cita-dt"
                type="datetime-local"
                required
                value={adminStartLocal}
                onChange={(e) => setAdminStartLocal(e.target.value)}
                className="h-12 w-full rounded-lg border border-slate-300 px-3 text-base"
                step={300}
              />
            </div>
            <div className="flex flex-col">
              <label className="mb-1.5 min-h-[1.25rem] text-sm font-medium text-slate-700" htmlFor="cita-dur">
                Duración (min)
              </label>
              <select
                id="cita-dur"
                value={durationMin}
                onChange={(e) => setDurationMin(parseInt(e.target.value, 10))}
                className="h-12 w-full rounded-lg border border-slate-300 px-3 text-base"
              >
                {DUR.map((d) => (
                  <option key={d} value={d}>
                    {d} min
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {preview && selected && !preview.same && (
        <div className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 text-sm text-slate-800">
          <p className="font-medium text-indigo-950">Resumen de horario</p>
          <p>
            <span className="text-slate-500">Huso abogado ({shortTimezone(preview.lawTz)}):</span>{' '}
            {utcIsoToLocalDisplay(preview.startsAtUtc, preview.lawTz, "cccc d MMM yyyy, HH:mm")} –{' '}
            {utcIsoToLocalDisplay(preview.endsAtUtc, preview.lawTz, 'HH:mm')}
          </p>
          <p className="border-t border-indigo-200/60 pt-2">
            <span className="text-slate-500">Tu huso o perfil ({shortTimezone(preview.viewTz)}):</span>{' '}
            {utcIsoToLocalDisplay(preview.startsAtUtc, preview.viewTz, "cccc d MMM yyyy, HH:mm")} –{' '}
            {utcIsoToLocalDisplay(preview.endsAtUtc, preview.viewTz, 'HH:mm')}
          </p>
          <p className="text-xs text-slate-600">
            La cita se guarda en una sola franja en UTC: las dos líneas muestran el mismo instante visto con el reloj
            de cada huso.
          </p>
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-800">Notas (opcional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="h-12 w-full rounded-lg bg-indigo-600 text-base font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50"
      >
        {loading ? 'Guardando…' : 'Crear cita'}
      </button>
    </form>
  );
}
