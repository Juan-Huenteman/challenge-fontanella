'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppointmentsListActions } from '@/app/(main)/appointments/list-actions';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';
import { isAdmin } from '@/lib/roles';
import { APPOINTMENT_STATUS_LABEL, APPOINTMENT_TYPE_LABEL } from '@/lib/appointment-labels';
import { utcIsoToLocalDisplay } from '@/lib/datetime';
import { shortTimezone } from '@/lib/tzLabel';
import type { Appointment, AppointmentStatus, Lawyer, UserRole } from '@/lib/types';

/**
 * Listado de citas con filtros. Pensado para incrustarse en `/calendario?tab=list`.
 * Solo admin puede filtrar por abogado; el resto ve las citas según su rol en el API.
 */
export function AppointmentsListPanel() {
  const router = useRouter();
  const sp = useSearchParams();
  const lawyerIdStr = sp.get('lawyerId') || '';
  const statusStr = sp.get('status') || '';
  const [role, setRole] = useState<UserRole | null>(() => getStoredUser()?.role ?? null);

  useEffect(() => {
    const fn = () => setRole(getStoredUser()?.role ?? null);
    window.addEventListener('la-session', fn);
    return () => window.removeEventListener('la-session', fn);
  }, []);

  const isAdminUser = isAdmin(role);
  const [list, setList] = useState<Appointment[]>([]);
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const status: AppointmentStatus | null = statusStr
      ? (statusStr as AppointmentStatus)
      : null;
    const uuidRe =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const validFromUrl = lawyerIdStr && uuidRe.test(lawyerIdStr) ? lawyerIdStr : null;
    const validLawyer: string | null = isAdminUser ? validFromUrl : null;

    let alive = true;
    (async () => {
      setErr(null);
      setDone(false);
      try {
        const [appts, lws] = await Promise.all([
          api.appointments.list({ lawyerId: validLawyer, status }),
          isAdminUser ? api.lawyers.list() : Promise.resolve<Lawyer[]>([]),
        ]);
        if (!alive) return;
        setList(appts);
        setLawyers(lws);
      } catch (e) {
        if (alive) setErr(e instanceof Error ? e.message : 'Error');
      } finally {
        if (alive) setDone(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [lawyerIdStr, statusStr, isAdminUser]);

  const byLawyer = (id: string) => lawyers.find((l) => l.id === id);

  if (err) {
    return <p className="text-rose-700">{err}</p>;
  }
  if (!done) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        {isAdminUser
          ? 'Filtrá por abogado o estado. Hacé doble clic en una fila para abrir el detalle; las franjas usan el reloj de cada abogado.'
          : 'Filtrá por estado. Doble clic en una cita para el detalle. Las horas usan el reloj de cada abogado y solo ves lo que te corresponde.'}
      </p>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <form
          className="flex flex-wrap items-end gap-3"
          action={ROUTES.CALENDARIO}
          method="get"
        >
          <input type="hidden" name="tab" value="list" />
          {isAdminUser && (
            <label className="block text-sm">
              <span className="text-slate-500">Abogado</span>
              <select
                name="lawyerId"
                defaultValue={lawyerIdStr}
                className="mt-1 block w-56 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
              >
                <option value="">Todos</option>
                {lawyers.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.firstName} {l.lastName}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-sm">
            <span className="text-slate-500">Estado</span>
            <select
              name="status"
              defaultValue={statusStr}
              className="mt-1 block w-44 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              <option value="">Todos</option>
              <option value="SCHEDULED">Programada</option>
              <option value="CANCELLED">Cancelada</option>
              <option value="COMPLETED">Completada</option>
            </select>
          </label>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Aplicar
          </button>
        </form>
        <Link
          href={ROUTES.APPOINTMENTS_NEW}
          className="inline-flex w-fit items-center justify-center rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Nueva cita
        </Link>
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-slate-500">No hay citas con estos filtros.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-[56rem] w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90">
                <th className="px-3 py-3 font-semibold text-slate-700 sm:px-4">Detalles</th>
                <th className="w-28 px-3 py-3 font-semibold text-slate-700 sm:px-4">Tipo</th>
                <th className="w-28 px-3 py-3 font-semibold text-slate-700 sm:px-4">Estado</th>
                <th className="w-40 px-3 py-3 font-semibold text-slate-700 sm:px-4">Fecha</th>
                <th className="w-32 px-3 py-3 font-semibold text-slate-700 sm:px-4">Hora</th>
                <th className="w-10 px-2 py-3 text-right font-semibold text-slate-700 sm:px-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((a) => {
                const l = a.lawyer || byLawyer(a.lawyerId);
                const tz = l?.timezone ?? 'UTC';
                const dateStr = utcIsoToLocalDisplay(a.startsAtUtc, tz, "cccc, d MMM yyyy");
                const timeStr = `${utcIsoToLocalDisplay(a.startsAtUtc, tz, 'HH:mm')} – ${utcIsoToLocalDisplay(
                  a.endsAtUtc,
                  tz,
                  'HH:mm'
                )}`;
                return (
                  <tr
                    key={a.id}
                    onDoubleClick={() => router.push(ROUTES.cita(a.id))}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50/80 cursor-pointer"
                  >
                    <td className="px-3 py-3 align-top sm:px-4">
                      <p className="font-medium text-slate-900">
                        {a.clientName} · {a.clientEmail}
                      </p>
                      <p className="mt-0.5 text-slate-600">
                        {l
                          ? `${l.firstName} ${l.lastName} · ${l.city} · ${shortTimezone(l.timezone)}`
                          : `Abogado #${a.lawyerId}`}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top text-slate-800 sm:px-4">
                      {APPOINTMENT_TYPE_LABEL[a.type] ?? a.type}
                    </td>
                    <td className="px-3 py-3 align-top text-slate-800 sm:px-4">
                      {APPOINTMENT_STATUS_LABEL[a.status] ?? a.status}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 align-top text-slate-800 sm:px-4">
                      {dateStr}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 align-top text-slate-800 sm:px-4">
                      {timeStr}
                    </td>
                    <td
                      className="px-2 py-3 text-right align-top sm:px-3"
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                    >
                      <AppointmentsListActions id={a.id} currentStatus={a.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
