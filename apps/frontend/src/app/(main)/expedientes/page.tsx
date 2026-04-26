'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';
import { isAdmin, isAsociado, isUser } from '@/lib/roles';
import type { ExpedienteListItem, Lawyer, UserRole } from '@/lib/types';

export default function ExpedientesPage() {
  const u = getStoredUser();
  const role: UserRole | null = u?.role ?? null;
  const [list, setList] = useState<ExpedienteListItem[]>([]);
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [clientes, setClientes] = useState<{ id: string; email: string }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const canCreate = isAdmin(role) || isAsociado(role);

  const [ctitle, setCtitle] = useState('');
  const [cdesc, setCdesc] = useState('');
  const [cuser, setCuser] = useState('');
  const [cpick, setCpick] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const [e, l] = await Promise.all([api.expedientes.list(), api.lawyers.list()]);
      setList(e);
      setLawyers(l);
      if (canCreate) {
        const c = await api.expedientes.listClientes();
        setClientes(c);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error al cargar');
    } finally {
      setLoading(false);
    }
  }, [canCreate]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleLaw = (id: string) => {
    setCpick((p) => ({ ...p, [id]: !p[id] }));
  };

  const onCreate = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setMsg(null);
    if (!cuser) {
      setErr('Elegí el usuario del expediente');
      return;
    }
    const lawyerIds = Object.entries(cpick)
      .filter(([, v]) => v)
      .map(([k]) => k);
    if (lawyerIds.length === 0) {
      setErr('Incluí al menos un abogado');
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      await api.expedientes.create({
        userId: cuser,
        title: ctitle.trim(),
        description: cdesc.trim() ? cdesc.trim() : null,
        lawyerIds,
      });
      setMsg('Expediente creado');
      setCtitle('');
      setCdesc('');
      setCuser('');
      setCpick({});
      setShowCreate(false);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error al crear');
    } finally {
      setSaving(false);
    }
  };

  const blurb = isAdmin(role)
    ? 'Como administrador ves todos los expedientes. Cada carpeta vincula un usuario cliente con abogados; las actividades quedan en historial en la ficha.'
    : isAsociado(role)
      ? 'Ves los expedientes en los que participás como abogado. Agregá actividades y seguí el hilo con cada cliente.'
      : 'Solo ves expedientes vinculados a tu usuario. El estudio carga novedades y el historial en cada carpeta.';

  if (loading) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Expedientes</h1>
        <p className="mt-2 max-w-3xl text-slate-600">{blurb}</p>
      </div>

      {err && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {err}
        </p>
      )}
      {msg && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {msg}
        </p>
      )}

      {canCreate && (
        <div>
          {!showCreate ? (
            <button
              type="button"
              onClick={() => {
                setShowCreate(true);
                setErr(null);
                setMsg(null);
              }}
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              Crear expediente
            </button>
          ) : (
            <form
              onSubmit={onCreate}
              className="max-w-2xl space-y-4 rounded-2xl border border-indigo-200/60 bg-gradient-to-b from-indigo-50/40 to-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900">Nuevo expediente</h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreate(false);
                    setErr(null);
                  }}
                  className="shrink-0 text-sm text-slate-500 hover:text-slate-800"
                >
                  Cerrar
                </button>
              </div>
              <div>
                <label className="text-sm text-slate-600">Usuario (cliente)</label>
                <select
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  value={cuser}
                  onChange={(e) => setCuser(e.target.value)}
                  required
                >
                  <option value="">Elegir…</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.email}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-600">Título</label>
                <input
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  value={ctitle}
                  onChange={(e) => setCtitle(e.target.value)}
                  required
                  maxLength={200}
                />
              </div>
              <div>
                <label className="text-sm text-slate-600">Descripción (opcional)</label>
                <textarea
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  value={cdesc}
                  onChange={(e) => setCdesc(e.target.value)}
                  rows={2}
                />
              </div>
              <fieldset>
                <legend className="text-sm text-slate-600">Abogados asignados</legend>
                <div className="mt-1 flex max-h-40 flex-col flex-wrap gap-2 text-sm text-slate-800">
                  {lawyers.map((l) => (
                    <label key={l.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={cpick[l.id] ?? false}
                        onChange={() => toggleLaw(l.id)}
                      />
                      {l.firstName} {l.lastName}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {saving ? '…' : 'Crear expediente'}
              </button>
            </form>
          )}
        </div>
      )}

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-500">
          {isUser(role) ? 'Tus carpetas' : isAdmin(role) ? 'Todas las carpetas' : 'Carpetas en las que participás'}
        </h2>
        {list.length === 0 ? (
          <p className="text-sm text-slate-500">No hay expedientes a mostrar con tu rol.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2">
            {list.map((e) => (
              <li
                key={e.id}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
              >
                <Link
                  href={ROUTES.expediente(e.id)}
                  className="block space-y-2 text-left focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  <p className="text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                    {e.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Cliente: <span className="text-slate-700">{e.user?.email ?? '—'}</span>
                  </p>
                  <p className="text-sm text-slate-600 line-clamp-2">
                    Abogados:{' '}
                    <span className="font-medium text-slate-800">
                      {(e.lawyers ?? []).map((l) => `${l.firstName} ${l.lastName}`).join(' · ') || '—'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">Actualizado {new Date(e.updatedAt).toLocaleString('es-AR')}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
