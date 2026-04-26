'use client';

import type { EventInput } from '@fullcalendar/core';
import esLocale from '@fullcalendar/core/locales/es';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { AppointmentsListPanel } from '@/components/appointments/AppointmentsListPanel';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';
import { isAdmin, isAsociado } from '@/lib/roles';
import type { Appointment, Lawyer, UserRole } from '@/lib/types';
import { shortTimezone } from '@/lib/tzLabel';

const calLocale = {
  ...esLocale,
  buttonText: {
    ...esLocale.buttonText,
    prev: 'Anterior',
    next: 'Siguiente',
  },
};

function fmtLocalYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const tabBtn = (active: boolean) =>
  `rounded-md px-3 py-1.5 text-sm font-medium transition ${
    active
      ? 'bg-white text-slate-900 shadow-sm'
      : 'text-slate-600 hover:text-slate-900'
  }`;

function CalendarioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab') === 'list' ? 'list' : 'calendar';

  const [u, setU] = useState(() => getStoredUser());
  useEffect(() => {
    setU(getStoredUser());
    const fn = () => setU(getStoredUser());
    window.addEventListener('la-session', fn);
    return () => window.removeEventListener('la-session', fn);
  }, []);
  const role: UserRole | null = u?.role ?? null;
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [lawyerId, setLawyerId] = useState<string | ''>('');
  const [events, setEvents] = useState<EventInput[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);

  const setView = (next: 'calendar' | 'list') => {
    if (next === 'list') {
      const p = new URLSearchParams(searchParams.toString());
      p.set('tab', 'list');
      router.push(`${ROUTES.CALENDARIO}?${p.toString()}`);
    } else {
      router.push(ROUTES.CALENDARIO);
    }
  };

  useEffect(() => {
    if (role == null) return;
    void (async () => {
      try {
        const list = await api.lawyers.list();
        setLawyers(list);
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'No se pudo cargar abogados');
      }
    })();
  }, [role, u?.lawyerId]);

  useEffect(() => {
    if (isAsociado(role) && u?.lawyerId) {
      setLawyerId(u.lawyerId);
    }
  }, [role, u?.lawyerId]);

  useEffect(() => {
    if (isAdmin(role) && lawyers.length > 0 && lawyerId === '') {
      setLawyerId(lawyers[0].id);
    }
  }, [role, lawyers, lawyerId]);

  const load = useCallback(
    async (from: string, to: string) => {
      setErr(null);
      try {
        const q: { from: string; to: string; lawyerId?: string } = { from, to };
        if (isAsociado(role) && u?.lawyerId) {
          /* backend aplica abogado vinculado al usuario */
        } else if (isAdmin(role) && typeof lawyerId === 'string' && lawyerId) {
          q.lawyerId = lawyerId;
        }
        const appts: Appointment[] = await api.appointments.list(q);
        setEvents(
          appts.map((a) => ({
            id: String(a.id),
            title: `${a.clientName} · ${
              a.lawyer ? `${a.lawyer.firstName} ${a.lawyer.lastName}` : 'Abogado'
            }`,
            start: a.startsAtUtc,
            end: a.endsAtUtc,
            textColor: '#0f172a',
            backgroundColor: '#e0e7ff',
            borderColor: '#818cf8',
            classNames: ['la-cal-event'],
            extendedProps: { status: a.status, type: a.type },
          }))
        );
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Error al cargar el calendario');
      }
    },
    [lawyerId, role, u?.lawyerId]
  );

  useEffect(() => {
    if (tab === 'list' || !range) return;
    void load(range.from, range.to);
  }, [load, range, tab]);

  const onDatesSet = (arg: { start: Date; end: Date }) => {
    const from = fmtLocalYmd(arg.start);
    const endExcl = new Date(arg.end);
    endExcl.setDate(endExcl.getDate() - 1);
    const to = fmtLocalYmd(endExcl);
    setRange({ from, to });
  };

  const goNewAppointment = (dateStr: string) => {
    const p = new URLSearchParams();
    p.set('date', dateStr);
    if (isAdmin(role) && typeof lawyerId === 'string' && lawyerId) {
      p.set('lawyerId', lawyerId);
    } else if (isAsociado(role) && u?.lawyerId) {
      p.set('lawyerId', u.lawyerId);
    }
    const qs = p.toString();
    router.push(qs ? `${ROUTES.APPOINTMENTS_NEW}?${qs}` : ROUTES.APPOINTMENTS_NEW);
  };

  const onDateClick = (arg: { dateStr: string }) => {
    goNewAppointment(arg.dateStr);
  };

  if (role == null) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  const newHref = (() => {
    const p = new URLSearchParams();
    if (isAdmin(role) && typeof lawyerId === 'string' && lawyerId) {
      p.set('lawyerId', lawyerId);
    } else if (isAsociado(role) && u?.lawyerId) {
      p.set('lawyerId', u.lawyerId);
    }
    const qs = p.toString();
    return qs ? `${ROUTES.APPOINTMENTS_NEW}?${qs}` : ROUTES.APPOINTMENTS_NEW;
  })();

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Calendario</h1>
          <div className="mt-1 text-sm text-slate-600">
            {tab === 'list'
              ? 'Listado de citas con filtros. Hacé doble clic en una fila para abrir el detalle.'
              : 'Tocá un día para agendar. Doble clic en un evento para ver y editar el detalle. El reloj de las franjas es el de tu dispositivo; al guardar, cada cita sigue el horario del abogado.'}
          </div>
        </div>
        <div className="flex shrink-0 flex-row flex-wrap items-center justify-end gap-2 sm:gap-3">
          <div
            className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
            role="tablist"
            aria-label="Vista de calendario"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'calendar'}
              className={tabBtn(tab === 'calendar')}
              onClick={() => setView('calendar')}
            >
              Vista calendario
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'list'}
              className={tabBtn(tab === 'list')}
              onClick={() => setView('list')}
            >
              Listado de citas
            </button>
          </div>
          {tab === 'calendar' && (
            <Link
              href={newHref}
              className="inline-flex h-10 min-w-[8.5rem] items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow hover:bg-indigo-500"
            >
              Nueva cita
            </Link>
          )}
        </div>
      </div>

      {tab === 'list' && (
        <Suspense fallback={<p className="text-slate-500">Cargando listado…</p>}>
          <AppointmentsListPanel />
        </Suspense>
      )}

      {tab === 'calendar' && (
        <>
          {isAdmin(role) && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="block text-sm">
                <span className="text-slate-500">Abogado (vista del calendario)</span>
                <select
                  className="mt-1 block w-64 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
                  value={lawyerId === '' ? '' : String(lawyerId)}
                  onChange={(e) => {
                    setLawyerId(e.target.value);
                  }}
                >
                  {lawyers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.firstName} {l.lastName} · {l.city} ({shortTimezone(l.timezone)})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {err && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {err}
            </p>
          )}

          <div className="fc-theme-standard overflow-hidden rounded-xl border border-slate-200 bg-white p-2 sm:p-3">
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
              initialView="dayGridMonth"
              locale={calLocale}
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
              }}
              height="auto"
              dateClick={onDateClick}
              dayMaxEvents
              datesSet={onDatesSet}
              events={events}
              eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
              eventDidMount={(info) => {
                const el = info.el;
                el.setAttribute('title', 'Doble clic para abrir el detalle');
                const go = (e: Event) => {
                  e.preventDefault();
                  e.stopPropagation();
                  router.push(ROUTES.cita(String(info.event.id)));
                };
                el.addEventListener('dblclick', go);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default function CalendarioPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Cargando…</p>}>
      <CalendarioContent />
    </Suspense>
  );
}
