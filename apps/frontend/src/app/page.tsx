'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/constants/paths';
import type { Specialty } from '@/lib/types';

const CITIES = [
  { t: 'CABA & GBA', d: 'Oficina central y reuniones híbrido / online.' },
  { t: 'Interior', d: 'Córdoba, Rosario, Mendoza: agenda coordinada a distancia o presencial según el caso.' },
  { t: 'Latam', d: 'Asesoramiento a personas y negocios con vínculo en Argentina y la región.' },
];

const STATS = [
  { n: '15+', l: 'años de experiencia' },
  { n: '12', l: 'áreas de práctica' },
  { n: '100%', l: 'primera consulta informada' },
];

export default function LandingPage() {
  const [specs, setSpecs] = useState<Specialty[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let c = true;
    void (async () => {
      try {
        const s = await api.specialties.list({ publicRequest: true });
        if (c) setSpecs(s);
      } catch {
        if (c) {
          setErr('No se pudieron cargar las especialidades');
        }
      }
    })();
    return () => {
      c = false;
    };
  }, []);

  const citaSinCargoHref = `${ROUTES.REGISTER}?from=${encodeURIComponent(ROUTES.APPOINTMENTS_NEW)}`;

  return (
    <div className="w-full">
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="relative mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-indigo-200/90">
            Estudio Fontanella
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            Derecho claro
            <span className="block text-indigo-200">en cada decisión</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-200/90 sm:text-xl">
            Defendemos tus intereses con trayectoria, criterio y cercanía. Consultá a nuestro equipo y
            coordiná tu primera cita con total transparencia.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link
              href={citaSinCargoHref}
              className="inline-flex min-w-[220px] items-center justify-center rounded-xl bg-white px-8 py-3.5 text-base font-bold text-indigo-900 shadow-lg transition hover:bg-indigo-50"
            >
              Agendar cita sin cargo
            </Link>
            <Link
              href={ROUTES.LAWYERS}
              className="inline-flex min-w-[200px] items-center justify-center rounded-xl border-2 border-white/40 bg-white/5 px-8 py-3.5 text-base font-semibold text-white backdrop-blur transition hover:bg-white/10"
            >
              Conocer al equipo
            </Link>
          </div>
          <p className="mt-4 text-sm text-indigo-200/80">
            Creá tu cuenta o iniciá sesión. La primera cita informativa para nuevos asuntos es{' '}
            <span className="font-semibold text-white">gratuita y sin compromiso</span>.
          </p>
        </div>
      </section>

      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-14 sm:grid-cols-3 sm:px-6">
          {STATS.map((s) => (
            <div key={s.l} className="text-center">
              <p className="text-3xl font-bold text-indigo-600 sm:text-4xl">{s.n}</p>
              <p className="mt-1 text-sm font-medium uppercase tracking-wide text-slate-500">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Presencia</h2>
            <p className="mt-3 text-slate-600">
              Acompañamos a personas, familias y negocios desde la Capital y con alcance a todo el país.
            </p>
          </div>
          <ul className="mt-12 grid gap-6 sm:grid-cols-3">
            {CITIES.map((c) => (
              <li
                key={c.t}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <h3 className="text-lg font-semibold text-slate-900">{c.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Especialidades
            </h2>
            <p className="mt-3 text-slate-600">
              Un equipo multidisciplinario con foco en calidad, tiempo de respuesta y acompañamiento
              continuo.
            </p>
          </div>
          {err && <p className="mt-6 text-center text-sm text-amber-800">{err}</p>}
          <ul className="mt-10 flex flex-wrap justify-center gap-3">
            {specs.length === 0 && !err ? (
              <li className="text-sm text-slate-500">Cargando…</li>
            ) : (
              specs.map((s) => (
                <li
                  key={s.id}
                  className="rounded-full border border-indigo-100 bg-indigo-50/80 px-4 py-2 text-sm font-medium text-indigo-900"
                >
                  {s.name}
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      <section className="bg-gradient-to-b from-slate-100 to-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <blockquote className="text-2xl font-medium leading-relaxed text-slate-800 sm:text-3xl">
            &ldquo;Buscamos que entiendas el camino legal antes de firmar. La confianza se construye con
            información y criterio.&rdquo;
          </blockquote>
          <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-slate-500">
            Estudio Fontanella
          </p>
        </div>
      </section>

      <section className="bg-slate-900 py-20 text-center text-white sm:py-24">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Entrá y coordiná en minutos</h2>
          <p className="mt-4 text-lg text-slate-300">
            Nuestra plataforma reúne calendario, abogados y registro de citas. Primera cita informativa{' '}
            <span className="text-white">sin costo</span> para que evalués encaje y próximos pasos.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link
              href={citaSinCargoHref}
              className="inline-flex w-full min-w-[220px] items-center justify-center rounded-xl bg-indigo-500 px-8 py-3.5 text-base font-bold text-white shadow-lg transition hover:bg-indigo-400 sm:w-auto"
            >
              Comenzar: cita sin cargo
            </Link>
            <Link
              href={ROUTES.LOGIN}
              className="inline-flex w-full min-w-[180px] items-center justify-center rounded-xl border-2 border-white/30 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-white/10 sm:w-auto"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
