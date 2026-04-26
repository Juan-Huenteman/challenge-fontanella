'use client';

import { DateTime } from 'luxon';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { isAdmin, isAsociado } from '@/lib/roles';
import { ROUTES, calendarioUrl } from '@/lib/constants/paths';
import { utcIsoToLocalDisplay } from '@/lib/datetime';
import type { Appointment, UserRole } from '@/lib/types';
import { shortTimezone } from '@/lib/tzLabel';
import { StatusBadge } from '@/components/StatusBadge';

const card =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow';

function nextUpcoming(appointments: Appointment[]) {
  const now = DateTime.utc();
  return appointments
    .filter(
      (a) =>
        a.status === 'SCHEDULED' && DateTime.fromISO(a.startsAtUtc, { zone: 'utc' }) > now
    )
    .sort(
      (a, b) => new Date(a.startsAtUtc).getTime() - new Date(b.startsAtUtc).getTime()
    )
    .slice(0, 5);
}

function DashboardAsociado() {
  const u = getStoredUser();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let c = true;
    void (async () => {
      setErr(null);
      try {
        const a = await api.appointments.list();
        if (c) setAppointments(a);
      } catch (e) {
        if (c) setErr(e instanceof Error ? e.message : 'Error al cargar datos');
      } finally {
        if (c) setDone(true);
      }
    })();
    return () => {
      c = false;
    };
  }, []);

  const scheduled = appointments.filter((a) => a.status === 'SCHEDULED').length;
  const upcoming = nextUpcoming(appointments);

  if (err) {
    return (
      <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800">
        {err}. Revisá que el servidor esté en marcha y la URL del API en el entorno.
      </p>
    );
  }
  if (!done) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Bienvenido</h1>
        <p className="mt-1 text-slate-600">
          Gestioná las citas del calendario de tu estudio. Cuenta:{' '}
          <span className="font-medium text-slate-800">{u?.email}</span>
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={card}>
          <p className="text-sm font-medium text-slate-500">Citas programadas</p>
          <p className="mt-1 text-3xl font-semibold text-sky-800">{scheduled}</p>
        </div>
        <div className={`${card} flex flex-col justify-center`}>
          <Link
            href={ROUTES.CALENDARIO}
            className="text-center text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            Abrir calendario
          </Link>
        </div>
      </div>
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Próximas citas</h2>
          <Link
            href={calendarioUrl({ tab: 'list' })}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            Ver todas
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-500">No hay citas futuras en agenda.</p>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((a) => {
              const tz = a.lawyer?.timezone;
              return (
                <li
                  key={a.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-slate-900">{a.clientName}</p>
                    {tz && (
                      <p className="text-xs text-slate-500">
                        {utcIsoToLocalDisplay(a.startsAtUtc, tz, 'f')} –{' '}
                        {utcIsoToLocalDisplay(a.endsAtUtc, tz, 't')}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function DashboardUsuario() {
  const u = getStoredUser();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let c = true;
    void (async () => {
      setErr(null);
      try {
        const a = await api.appointments.list();
        if (c) setAppointments(a);
      } catch (e) {
        if (c) setErr(e instanceof Error ? e.message : 'Error al cargar datos');
      } finally {
        if (c) setDone(true);
      }
    })();
    return () => {
      c = false;
    };
  }, []);

  const scheduled = appointments.filter((a) => a.status === 'SCHEDULED').length;
  const upcoming = nextUpcoming(appointments);

  if (err) {
    return (
      <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800">
        {err}. Revisá que el servidor esté en marcha y la URL del API en el entorno.
      </p>
    );
  }
  if (!done) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hola de nuevo</h1>
        <p className="mt-1 text-slate-600">
          Coordiná reuniones y reservá turnos desde el calendario. Cuenta:{' '}
          <span className="font-medium text-slate-800">{u?.email}</span>
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className={card}>
          <p className="text-sm font-medium text-slate-500">Citas que coordinaste (activas)</p>
          <p className="mt-1 text-3xl font-semibold text-sky-800">{scheduled}</p>
        </div>
        <div className={`${card} flex flex-col justify-center`}>
          <Link
            href={ROUTES.APPOINTMENTS_NEW}
            className="text-center text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            Coordinar una nueva cita
          </Link>
        </div>
        <div className={`${card} flex flex-col justify-center`}>
          <Link
            href={ROUTES.CALENDARIO}
            className="text-center text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            Ver calendario
          </Link>
        </div>
      </div>
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Tus próximas citas</h2>
          <Link
            href={calendarioUrl({ tab: 'list' })}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            Ver listado
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-500">Todavía no tenés citas coordinadas a futuro.</p>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((a) => {
              const tz = a.lawyer?.timezone;
              return (
                <li
                  key={a.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-slate-900">{a.clientName}</p>
                    <p className="text-sm text-slate-600">
                      {a.lawyer
                        ? `${a.lawyer.firstName} ${a.lawyer.lastName} · ${a.lawyer.city}`
                        : `Abogado #${a.lawyerId}`}
                    </p>
                    {tz && (
                      <p className="text-xs text-slate-500">
                        {utcIsoToLocalDisplay(a.startsAtUtc, tz, 'f')} –{' '}
                        {utcIsoToLocalDisplay(a.endsAtUtc, tz, 't')}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function DashboardAdmin() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [lawyers, setLawyers] = useState<{ id: string; firstName: string; lastName: string }[]>(
    []
  );
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let c = true;
    void (async () => {
      setErr(null);
      try {
        const [a, l] = await Promise.all([api.appointments.list(), api.lawyers.list()]);
        if (c) {
          setAppointments(a);
          setLawyers(l);
        }
      } catch (e) {
        if (c) setErr(e instanceof Error ? e.message : 'Error al cargar datos');
      } finally {
        if (c) setDone(true);
      }
    })();
    return () => {
      c = false;
    };
  }, []);

  const scheduled = appointments.filter((a) => a.status === 'SCHEDULED').length;
  const cancelled = appointments.filter((a) => a.status === 'CANCELLED').length;
  const completed = appointments.filter((a) => a.status === 'COMPLETED').length;
  const upcoming = nextUpcoming(appointments);

  if (err) {
    return (
      <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800">
        {err}. Revisá que el servidor esté en marcha y la URL del API en el entorno.
      </p>
    );
  }
  if (!done) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Panel de administración</h1>
        <p className="mt-1 text-slate-600">
          Vista global de firmas, citas y accesos. Gestioná cuentas en{' '}
          <Link href={ROUTES.ADMIN_USUARIOS} className="font-medium text-indigo-600">
            Usuarios
          </Link>
          .
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={card}>
          <p className="text-sm font-medium text-slate-500">Abogados</p>
          <p className="mt-1 text-3xl font-semibold text-slate-900">{lawyers.length}</p>
        </div>
        <div className={card}>
          <p className="text-sm font-medium text-slate-500">Citas programadas</p>
          <p className="mt-1 text-3xl font-semibold text-sky-800">{scheduled}</p>
        </div>
        <div className={card}>
          <p className="text-sm font-medium text-slate-500">Canceladas</p>
          <p className="mt-1 text-3xl font-semibold text-rose-700">{cancelled}</p>
        </div>
        <div className={card}>
          <p className="text-sm font-medium text-slate-500">Completadas</p>
          <p className="mt-1 text-3xl font-semibold text-emerald-700">{completed}</p>
        </div>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Próximas citas (todas las firmas)</h2>
          <Link
            href={calendarioUrl({ tab: 'list' })}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            Ver todas
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-500">No hay citas programadas a futuro.</p>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((a) => {
              const tz = a.lawyer?.timezone;
              return (
                <li
                  key={a.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-slate-900">{a.clientName}</p>
                    <p className="text-sm text-slate-600">
                      {a.lawyer
                        ? `${a.lawyer.firstName} ${a.lawyer.lastName} · ${a.lawyer.city} · ${shortTimezone(a.lawyer.timezone)}`
                        : `Abogado #${a.lawyerId}`}
                    </p>
                    {tz && (
                      <p className="text-xs text-slate-500">
                        {utcIsoToLocalDisplay(a.startsAtUtc, tz, 'f')} –{' '}
                        {utcIsoToLocalDisplay(a.endsAtUtc, tz, 't')}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export function RoleDashboard() {
  const u = getStoredUser();
  const role: UserRole | null = u?.role ?? null;
  if (role == null) {
    return <p className="text-slate-500">Cargando…</p>;
  }
  if (isAdmin(role)) {
    return <DashboardAdmin />;
  }
  if (isAsociado(role)) {
    return <DashboardAsociado />;
  }
  return <DashboardUsuario />;
}
