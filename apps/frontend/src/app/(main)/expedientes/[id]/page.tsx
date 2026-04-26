'use client';

import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';
import { isAdmin, isAsociado } from '@/lib/roles';
import type { ExpedienteDetail, UserRole } from '@/lib/types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatWhen(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function ExpedienteDetailPage() {
  const params = useParams();
  const id = String(params.id ?? '');
  const u = getStoredUser();
  const role: UserRole | null = u?.role ?? null;
  const canAct = isAdmin(role) || isAsociado(role);
  const [d, setD] = useState<ExpedienteDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    if (!UUID_RE.test(id)) return;
    setErr(null);
    try {
      const x = await api.expedientes.get(id);
      setD(x);
    } catch {
      setErr('No se pudo cargar');
    } finally {
      setDone(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const historial = useMemo(() => {
    const a = d?.actividades ?? [];
    return [...a].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [d?.actividades]);

  const addAct = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!body.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      await api.expedientes.addActividad(id, { body: body.trim() });
      setBody('');
      setShowNew(false);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  if (!UUID_RE.test(id)) {
    notFound();
  }
  if (!d && !done) {
    return <p className="text-slate-500">Cargando…</p>;
  }
  if (err && !d) {
    return <p className="text-rose-700">{err}</p>;
  }
  if (!d) {
    return null;
  }

  return (
    <div className="space-y-8">
      <Link
        href={ROUTES.EXPEDIENTES}
        className="inline-block text-sm font-medium text-indigo-600 hover:text-indigo-500"
      >
        ← Expedientes
      </Link>

      {/* Ficha principal */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 shadow-sm">
        <div className="border-b border-slate-200/80 bg-white/60 px-5 py-4 sm:px-6 sm:py-5">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">Expediente</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {d.title}
          </h1>
          {d.description && (
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{d.description}</p>
          )}
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-6">
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">Usuario (cliente)</p>
            <p className="mt-1 break-all text-sm font-semibold text-slate-900">{d.user?.email}</p>
            {d.user?.role && (
              <p className="mt-1 text-xs text-slate-500">Rol: {d.user.role}</p>
            )}
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">Equipo de abogados</p>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
              {(d.lawyers ?? []).map((l) => (
                <li key={l.id} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                  {l.firstName} {l.lastName}
                  <span className="text-xs text-slate-500">({l.email})</span>
                </li>
              ))}
            </ul>
            {(d.lawyers ?? []).length === 0 && <p className="mt-1 text-sm text-slate-500">—</p>}
          </div>
        </div>
        <div className="border-t border-slate-200/60 px-4 py-2 text-xs text-slate-400 sm:px-6">
          Creado {formatWhen(d.createdAt)} · Última novedad {formatWhen(d.updatedAt)}
        </div>
      </div>

      {err && d && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {err}
        </p>
      )}

      {/* Citas (solo carátula de abogado asignado) */}
      {d.citasConCliente && isAsociado(role) && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-b from-emerald-50/80 to-white p-4 shadow-sm sm:p-5">
            <h2 className="text-sm font-semibold text-emerald-900">Última cita con el cliente</h2>
            <p className="mt-2 text-lg font-medium text-slate-900">
              {d.citasConCliente.ultima
                ? formatWhen(d.citasConCliente.ultima.startsAtUtc)
                : '—'}
            </p>
            {d.citasConCliente.ultima && (
              <p className="mt-1 text-xs text-slate-500">Estado: {d.citasConCliente.ultima.status}</p>
            )}
          </div>
          <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-b from-sky-50/80 to-white p-4 shadow-sm sm:p-5">
            <h2 className="text-sm font-semibold text-sky-900">Próxima cita agendada</h2>
            <p className="mt-2 text-lg font-medium text-slate-900">
              {d.citasConCliente.proxima
                ? formatWhen(d.citasConCliente.proxima.startsAtUtc)
                : '—'}
            </p>
            {d.citasConCliente.proxima && (
              <p className="mt-1 text-xs text-slate-500">Estado: {d.citasConCliente.proxima.status}</p>
            )}
          </div>
        </div>
      )}

      {isAdmin(role) && (
        <p className="text-sm text-slate-500">
          Como administrador podés añadir actividades al flujo. Se registrarán a nombre de un abogado asignado.
        </p>
      )}

      {canAct && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-4 sm:p-5">
          {!showNew ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Registrar actividad</h2>
                <p className="text-sm text-slate-600">
                  Hechos, envíos, reuniones, notas al expediente. Visible para el cliente y el equipo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNew(true)}
                className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Añadir actividad
              </button>
            </div>
          ) : (
            <form onSubmit={addAct} className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">Nueva actividad</h2>
              <textarea
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                placeholder="Registrá un hecho, documento, reunión, etc."
                required
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {saving ? 'Guardando…' : 'Publicar actividad'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNew(false);
                    setBody('');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Historial tipo timeline (más reciente primero) */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Historial de actividades</h2>
            <p className="text-sm text-slate-600">Orden: más recientes primero.</p>
          </div>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {historial.length}
          </span>
        </div>

        {historial.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 py-10 text-center text-sm text-slate-500">
            Todavía no hay actividades registradas en este expediente.
          </div>
        ) : (
          <ol className="relative space-y-0 border-l-2 border-indigo-200/80 pl-6">
            {historial.map((a) => (
              <li
                key={a.id}
                className="relative mb-6 ms-0 last:mb-0"
              >
                <span
                  className="absolute -left-[30px] top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-indigo-500 bg-white ring-2 ring-indigo-100"
                  aria-hidden
                />
                <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {a.body}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    {a.author && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                        <span className="text-slate-500">Por</span>
                        <span className="font-medium text-slate-800">
                          {a.author.firstName} {a.author.lastName}
                        </span>
                      </span>
                    )}
                    <time dateTime={a.createdAt}>{formatWhen(a.createdAt)}</time>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
