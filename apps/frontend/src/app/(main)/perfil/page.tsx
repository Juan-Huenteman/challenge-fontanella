'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';
import { TimeZoneSelect } from '@/components/TimeZoneSelect';
import { shortTimezone } from '@/lib/tzLabel';
import type { MeUser } from '@/lib/types';

export default function PerfilPage() {
  const [me, setMe] = useState<MeUser | null>(null);
  const [tz, setTz] = useState('America/Argentina/Buenos_Aires');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [currentPass, setCurrentPass] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const m = await api.auth.me();
      setMe(m);
      setTz(m.preferredTimezone || 'America/Argentina/Buenos_Aires');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onSaveTz = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setSaving(true);
    void (async () => {
      try {
        const m = await api.auth.updateProfile({ preferredTimezone: tz });
        setMe(m);
        setMsg('Zona horaria actualizada');
      } catch (ex) {
        setErr(ex instanceof Error ? ex.message : 'Error');
      } finally {
        setSaving(false);
      }
    })();
  };

  const onSavePass = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    if (newPass !== newPass2) {
      setErr('Las contraseñas nuevas no coinciden');
      return;
    }
    if (newPass.length < 8) {
      setErr('La nueva contraseña debe tener al menos 8 caracteres');
      return;
    }
    setSaving(true);
    void (async () => {
      try {
        const m = await api.auth.updateProfile({
          newPassword: newPass,
          currentPassword: currentPass,
        });
        setMe(m);
        setNewPass('');
        setNewPass2('');
        setCurrentPass('');
        setMsg('Contraseña actualizada');
      } catch (ex) {
        setErr(ex instanceof Error ? ex.message : 'Error');
      } finally {
        setSaving(false);
      }
    })();
  };

  const u = getStoredUser();

  if (err && !me) {
    return <p className="text-rose-700">{err}</p>;
  }
  if (!me) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <Link href={ROUTES.APP_HOME} className="text-sm text-indigo-600 hover:underline">
          ← Volver al inicio
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Perfil</h1>
        <p className="mt-1 text-slate-600">
          {u?.email} · {u?.role} — el huso de preferencia se usa al mostrar resúmenes y horarios a tu medida.
        </p>
      </div>

      {err && <p className="text-sm text-rose-700">{err}</p>}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}

      <form
        onSubmit={onSaveTz}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-slate-900">Zona horaria de preferencia</h2>
        <TimeZoneSelect id="pref-tz" value={tz} onChange={setTz} disabled={saving} />
        <p className="text-xs text-slate-500">Referencia: {shortTimezone(tz) || '—'}</p>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {saving ? 'Guardando…' : 'Guardar huso horario'}
        </button>
      </form>

      <form
        onSubmit={onSavePass}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-slate-900">Cambiar contraseña</h2>
        <label className="block text-sm">
          <span className="text-slate-500">Contraseña actual</span>
          <input
            type="password"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={currentPass}
            onChange={(e) => setCurrentPass(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-500">Nueva contraseña (mín. 8)</span>
          <input
            type="password"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            minLength={8}
            autoComplete="new-password"
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-500">Repetir nueva contraseña</span>
          <input
            type="password"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={newPass2}
            onChange={(e) => setNewPass2(e.target.value)}
            minLength={8}
            autoComplete="new-password"
          />
        </label>
        <button
          type="submit"
          disabled={saving || !newPass}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? '…' : 'Actualizar contraseña'}
        </button>
      </form>
    </div>
  );
}
