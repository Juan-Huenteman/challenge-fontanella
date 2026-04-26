'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/constants/paths';

function RegisterForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const from = sp.get('from') || ROUTES.APP_HOME;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      await api.auth.register(email, password);
      if ('window' in globalThis) {
        globalThis.dispatchEvent(new Event('la-session'));
      }
      router.replace(from);
      router.refresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Crear cuenta</h1>
      <p className="mt-1 text-sm text-slate-600">Registrate como usuario para coordinar citas con abogados.</p>
      {err && (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {err}
        </p>
      )}
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <div>
          <label className="text-sm font-medium text-slate-700">Correo electrónico</label>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700">Contraseña (mín. 8 caracteres)</label>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Creando…' : 'Crear mi cuenta'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        ¿Ya tenés cuenta?{' '}
        <Link href={ROUTES.LOGIN} className="font-medium text-indigo-600 hover:text-indigo-500">
          Iniciar sesión
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center">
      <Suspense fallback={<p className="text-slate-500">Cargando…</p>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
