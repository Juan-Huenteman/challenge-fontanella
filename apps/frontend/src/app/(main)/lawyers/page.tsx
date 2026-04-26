'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/constants/paths';
import { getStoredUser } from '@/lib/auth';
import { isAdmin, isAsociado, isUser } from '@/lib/roles';
import type { Lawyer, Specialty, UserRole } from '@/lib/types';
import { shortTimezone } from '@/lib/tzLabel';

export default function LawyersPage() {
  const u = getStoredUser();
  const role: UserRole | null = u?.role ?? null;
  const [list, setList] = useState<Lawyer[]>([]);
  const [specs, setSpecs] = useState<Specialty[]>([]);
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const runSearch = useCallback(
    async (qVal: string, specIds: string[]) => {
      setErr(null);
      setDone(false);
      try {
        const l = await api.lawyers.list({
          q: qVal.trim() || null,
          specialtyIds: specIds.length ? specIds : null,
        });
        setList(l);
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Error');
      } finally {
        setDone(true);
      }
    },
    []
  );

  useEffect(() => {
    void (async () => {
      try {
        if (isAsociado(role) || isAdmin(role) || isUser(role)) {
          const s = await api.specialties.list();
          setSpecs(s);
        }
      } catch {
        // sin catálogo de especialidades
      }
    })();
  }, [role]);

  useEffect(() => {
    void runSearch('', []);
  }, [runSearch]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(q, pick);
  };

  const toggleSp = (id: string) => {
    setPick((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (err) {
    return <p className="text-rose-700">{err}</p>;
  }
  if (!done) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Abogados</h1>
          <p className="mt-1 text-slate-600">
            Cada profesional tiene un calendario propio. La sede define el huso y el horario en el que un cliente
            puede tomar turno; el abogado puede agendar fuera de ese rango si lo necesita.
          </p>
        </div>
        {isAdmin(role) && (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href={ROUTES.LAWYERS_NEW}
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
            >
              Crear abogado
            </Link>
            <Link
              href={ROUTES.ADMIN_SEDES}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50"
            >
              Sedes
            </Link>
          </div>
        )}
      </div>

      {isAsociado(role) && (
        <p className="text-sm text-slate-600">
          Tu cuenta pertenece a un calendario concreto; abajo se muestra a tu equipo.
        </p>
      )}

      {!isAsociado(role) && (
        <form
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-4"
          onSubmit={onSubmit}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block flex-1 text-sm">
              <span className="text-slate-500">Buscar por nombre o correo</span>
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="p. ej. Ana o ar.profesional@…"
              />
            </label>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Buscar
            </button>
          </div>
          {specs.length > 0 && (
            <div>
              <p className="text-sm text-slate-500">Especialidad</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {specs.map((s) => (
                  <label
                    key={s.id}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm has-[:checked]:border-indigo-300 has-[:checked]:bg-indigo-50"
                  >
                    <input
                      type="checkbox"
                      className="rounded border-slate-300"
                      checked={pick.includes(s.id)}
                      onChange={() => toggleSp(s.id)}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>
          )}
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((l) => (
          <div
            key={l.id}
            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex-1">
              <p className="text-lg font-semibold text-slate-900">
                {l.firstName} {l.lastName}
              </p>
              <p className="mt-1 text-sm text-slate-600">{l.email}</p>
              <p className="mt-2 text-sm text-slate-700">
                {l.city}, {l.country}
              </p>
              {l.address && (
                <p className="mt-1 text-sm text-slate-600">{l.address}</p>
              )}
              {l.sede && (
                <p className="mt-1 text-xs text-slate-500">
                  Sede: {l.sede.name} · {shortTimezone(l.sede.timezone)}
                </p>
              )}
              {l.specialties && l.specialties.length > 0 && (
                <p className="mt-2 text-sm text-slate-600">
                  {l.specialties.map((s) => s.name).join(' · ')}
                </p>
              )}
              <p className="mt-1 text-xs text-slate-500">Horario local: {shortTimezone(l.timezone)}</p>
            </div>
            <div className="mt-4 flex gap-2">
              <Link
                href={ROUTES.lawyer(l.id)}
                className="inline-flex flex-1 items-center justify-center rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
              >
                Ver detalle
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
