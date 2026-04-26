'use client';

import { DateTime } from 'luxon';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppointmentsListActions } from '@/app/(main)/appointments/list-actions';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ROUTES, calendarioUrl } from '@/lib/constants/paths';
import { localWallToUtcIso, utcIsoToLocalDisplay } from '@/lib/datetime';
import { isAdmin, isAsociado, isUser } from '@/lib/roles';
import { APPOINTMENT_STATUS_LABEL } from '@/lib/appointment-labels';
import { shortTimezone } from '@/lib/tzLabel';
import type { Appointment, ExpedienteListItem, UserRole } from '@/lib/types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TYPES = [
  { v: 'PRESENTIAL', label: 'Presencial' },
  { v: 'VIDEO_CALL', label: 'Videollamada' },
  { v: 'PHONE', label: 'Teléfono' },
] as const;

function utcToLocalInput(utcIso: string, iana: string): string {
  return DateTime.fromISO(utcIso, { zone: 'utc' }).setZone(iana).toFormat("yyyy-LL-dd'T'HH:mm");
}

export default function CitaDetailPage() {
  const params = useParams();
  const id = String(params.id ?? '');
  const u = getStoredUser();
  const role: UserRole | null = u?.role ?? null;
  const staff = isAdmin(role) || isAsociado(role);
  const usuario = isUser(role);

  const [a, setA] = useState<Appointment | null>(null);
  const [expedientes, setExpedientes] = useState<ExpedienteListItem[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadDone, setLoadDone] = useState(false);

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [type, setType] = useState<string>('PRESENTIAL');
  const [startLocal, setStartLocal] = useState('');
  const [endLocal, setEndLocal] = useState('');
  const [notes, setNotes] = useState('');
  const [expedienteId, setExpedienteId] = useState<string>('');

  const load = useCallback(async () => {
    if (!UUID_RE.test(id)) return;
    setErr(null);
    try {
      const [ap, ex] = await Promise.all([api.appointments.get(id), api.expedientes.list().catch(() => [])]);
      setA(ap);
      setExpedientes(ex);
      setClientName(ap.clientName);
      setClientEmail(ap.clientEmail);
      setType(ap.type);
      const tz = ap.lawyer?.sede?.timezone?.trim() || ap.lawyer?.timezone || 'UTC';
      setStartLocal(utcToLocalInput(ap.startsAtUtc, tz));
      setEndLocal(utcToLocalInput(ap.endsAtUtc, tz));
      setNotes(ap.notes ?? '');
      setExpedienteId(ap.expedienteId ?? ap.expediente?.id ?? '');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'No se pudo cargar la cita');
      setA(null);
    } finally {
      setLoadDone(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const wallTz = useMemo(() => {
    return a?.lawyer?.sede?.timezone?.trim() || a?.lawyer?.timezone || 'UTC';
  }, [a]);

  const linkableExpedientes = useMemo(() => {
    if (!a) return [] as ExpedienteListItem[];
    return expedientes.filter((e) => (e.lawyers ?? []).some((l) => l.id === a.lawyerId));
  }, [a, expedientes]);

  const canEdit = a?.status === 'SCHEDULED' && (staff || usuario);
  const viewerTz = u?.preferredTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!a || !canEdit) return;
    setSaving(true);
    setErr(null);
    try {
      const sUtc = localWallToUtcIso(startLocal, wallTz);
      const eUtc = localWallToUtcIso(endLocal, wallTz);
      const t0 = new Date(sUtc).getTime();
      const t1 = new Date(eUtc).getTime();
      if (!(t1 > t0)) {
        setErr('El fin debe ser posterior al inicio');
        setSaving(false);
        return;
      }
      const exp: string | null = expedienteId ? expedienteId : null;
      const updated = await api.appointments.update(a.id, {
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim().toLowerCase(),
        type,
        startsAtUtc: sUtc,
        endsAtUtc: eUtc,
        notes: notes.trim() ? notes.trim() : null,
        expedienteId: exp,
      });
      setA(updated);
    } catch (er) {
      setErr(er instanceof Error ? er.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  if (!UUID_RE.test(id)) notFound();
  if (!loadDone) {
    return <p className="text-slate-500">Cargando…</p>;
  }
  if (err && !a) {
    return (
      <div className="space-y-3">
        <p className="text-rose-700">{err}</p>
        <Link href={calendarioUrl({ tab: 'list' })} className="text-indigo-600 hover:text-indigo-500">
          ← Volver al calendario
        </Link>
      </div>
    );
  }
  if (!a) return null;

  const law = a.lawyer;
  const sameTz = law && law.timezone === viewerTz;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={calendarioUrl({ tab: 'list' })}
          className="inline-flex w-fit text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          ← Calendario
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Ref. {a.id.slice(0, 8)}…</span>
          <AppointmentsListActions id={a.id} currentStatus={a.status} />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/50 shadow-md">
        <div className="border-b border-slate-200/80 bg-white/50 px-5 py-5 sm:px-8 sm:py-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">Cita</p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {a.clientName}
          </h1>
          <p className="mt-2 text-slate-600">
            {law
              ? `${law.firstName} ${law.lastName} · ${law.city} · ${shortTimezone(law.timezone)}`
              : `Abogado #${a.lawyerId}`}
          </p>
          {law && (
            <p className="mt-1 text-sm text-slate-500">
              {utcIsoToLocalDisplay(a.startsAtUtc, law.timezone, "cccc d MMM yyyy")} ·{' '}
              {utcIsoToLocalDisplay(a.startsAtUtc, law.timezone, 'HH:mm')} –{' '}
              {utcIsoToLocalDisplay(a.endsAtUtc, law.timezone, 'HH:mm')}
            </p>
          )}
        </div>

        {err && (
          <p className="border-b border-rose-200 bg-rose-50/80 px-5 py-2 text-sm text-rose-800 sm:px-8">{err}</p>
        )}

        <form onSubmit={onSave} className="space-y-5 px-5 py-6 sm:px-8 sm:py-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-800">Contacto (nombre o razón social)</label>
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                disabled={!canEdit}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2.5 text-base disabled:cursor-not-allowed disabled:bg-slate-100"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-800">Email</label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                disabled={!canEdit}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2.5 text-base disabled:cursor-not-allowed disabled:bg-slate-100"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-800">Tipo de contacto</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={!canEdit}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2.5 text-base disabled:cursor-not-allowed"
              >
                {TYPES.map((t) => (
                  <option key={t.v} value={t.v}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-800">Estado</label>
              <p className="mt-2 rounded-lg border border-slate-200 bg-white/80 px-3 py-2.5 text-base text-slate-800">
                {APPOINTMENT_STATUS_LABEL[a.status] ?? a.status}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-200/60 bg-indigo-50/40 p-4 sm:p-5">
            <p className="text-sm font-medium text-slate-800">Horario (reloj de {shortTimezone(wallTz)})</p>
            <p className="mt-0.5 text-xs text-slate-600">Editá inicio y fin; la cita se guarda en UTC de forma coherente.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm text-slate-700">Inicio</label>
                <input
                  type="datetime-local"
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  disabled={!canEdit}
                  step={300}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label className="text-sm text-slate-700">Fin</label>
                <input
                  type="datetime-local"
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  disabled={!canEdit}
                  step={300}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base disabled:cursor-not-allowed"
                />
              </div>
            </div>
            {law && !sameTz && (
              <p className="mt-3 text-xs text-slate-600">
                Tu huso de perfil ({shortTimezone(viewerTz)}):{' '}
                {utcIsoToLocalDisplay(a.startsAtUtc, viewerTz, 'ff')} – {utcIsoToLocalDisplay(a.endsAtUtc, viewerTz, 't')}
              </p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-800">Vincular a expediente</label>
            <p className="text-xs text-slate-500">
              Solo expedientes con este abogado asignado y con el titular alineado al contacto de la cita.
            </p>
            <select
              value={expedienteId}
              onChange={(e) => setExpedienteId(e.target.value)}
              disabled={!canEdit}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2.5 text-base disabled:cursor-not-allowed"
            >
              <option value="">Sin expediente vinculado</option>
              {linkableExpedientes.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                  {ex.user?.email ? ` · ${ex.user.email}` : ''}
                </option>
              ))}
            </select>
            {a.expediente && (
              <Link
                href={ROUTES.expediente(a.expediente.id)}
                className="mt-2 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                Abrir «{a.expediente.title}» →
              </Link>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-800">Notas (opcional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              disabled={!canEdit}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2.5 text-base disabled:cursor-not-allowed"
            />
          </div>

          {canEdit && (
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 min-w-[9rem] items-center justify-center rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50"
              >
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
              <button
                type="button"
                onClick={() => void load()}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Descartar
              </button>
            </div>
          )}

          {!canEdit && (
            <p className="text-sm text-slate-600">Esta cita no se puede editar (no está en estado &quot;Programada&quot; o no tenés permisos).</p>
          )}
        </form>
      </div>
    </div>
  );
}
