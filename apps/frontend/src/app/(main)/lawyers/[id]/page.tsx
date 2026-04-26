'use client';

import Link from 'next/link';
import { ROUTES, calendarioUrl } from '@/lib/constants/paths';
import { notFound, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Appointment, Lawyer } from '@/lib/types';
import { utcIsoToLocalDisplay } from '@/lib/datetime';
import { StatusBadge, TypeBadge } from '@/components/StatusBadge';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function LawyerDetailPage() {
  const params = useParams();
  const id = String(params.id ?? '');
  const [lawyer, setLawyer] = useState<Lawyer | null>(null);
  const [apps, setApps] = useState<Appointment[]>([]);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!UUID_RE.test(id)) {
      return;
    }
    let c = true;
    (async () => {
      try {
        const [l, a] = await Promise.all([api.lawyers.get(id), api.appointments.list({ lawyerId: id })]);
        if (c) {
          setLawyer(l);
          setApps(a);
        }
      } catch {
        if (c) setFailed(true);
      } finally {
        if (c) setDone(true);
      }
    })();
    return () => {
      c = false;
    };
  }, [id]);

  if (!UUID_RE.test(id) || failed) {
    notFound();
  }
  if (!done || !lawyer) {
    return <p className="text-slate-500">Cargando…</p>;
  }
  const tz = lawyer.timezone;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={ROUTES.LAWYERS}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          ← Volver
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          {lawyer.firstName} {lawyer.lastName}
        </h1>
        <p className="mt-1 text-slate-600">{lawyer.email}</p>
        <p className="mt-1 text-slate-800">
          {lawyer.city}, {lawyer.country}
        </p>
        <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
          Resumen horario: {(tz.split('/').pop() ?? tz).replace(/_/g, ' ')}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href={`${ROUTES.APPOINTMENTS_NEW}?lawyerId=${encodeURIComponent(lawyer.id)}`}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500"
        >
          Crear cita
        </Link>
        <Link
          href={calendarioUrl({ tab: 'list', lawyerId: lawyer.id })}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Gestionar citas
        </Link>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Citas (hora local del abogado)</h2>
        {apps.length === 0 ? (
          <p className="text-sm text-slate-500">Sin citas asociadas.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80">
                <tr>
                  <th className="px-3 py-2 font-medium">Cliente</th>
                  <th className="px-3 py-2 font-medium">Inicio / fin (local)</th>
                  <th className="px-3 py-2 font-medium">Tipo</th>
                  <th className="px-3 py-2 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2">
                      <p className="font-medium text-slate-900">{a.clientName}</p>
                      <p className="text-xs text-slate-500">{a.clientEmail}</p>
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      <p>{utcIsoToLocalDisplay(a.startsAtUtc, tz, 'f')}</p>
                      <p className="text-xs">→ {utcIsoToLocalDisplay(a.endsAtUtc, tz, 't')}</p>
                    </td>
                    <td className="px-3 py-2">
                      <TypeBadge type={a.type} />
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
