'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { RoleGate } from '@/components/RoleGate';
import { ROLES } from '@/lib/roles';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/constants/paths';
import type { Sede, Specialty } from '@/lib/types';

function NuevoAbogadoContent() {
  const router = useRouter();
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [specs, setSpecs] = useState<Specialty[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [sedeId, setSedeId] = useState('');
  const [pick, setPick] = useState<string[]>([]);

  useEffect(() => {
    void (async () => {
      try {
        const [s, sp] = await Promise.all([api.sedes.list(), api.specialties.list()]);
        setSedes(s);
        setSpecs(sp);
        if (s[0]) setSedeId(s[0].id);
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Error al cargar sedes o especialidades');
      }
    })();
  }, []);

  const toggleSp = (id: string) => {
    setPick((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sedeId) {
      setErr('Creá al menos una sede antes (Administración de sedes).');
      return;
    }
    setErr(null);
    setSaving(true);
    void (async () => {
      try {
        await api.lawyers.createWithUser({
          email: email.trim(),
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          country: country.trim(),
          city: city.trim(),
          address: address.trim() || undefined,
          sedeId,
          specialtyIds: pick.length ? pick : undefined,
        });
        router.push(ROUTES.LAWYERS);
        router.refresh();
      } catch (ex) {
        setErr(ex instanceof Error ? ex.message : 'Error');
      } finally {
        setSaving(false);
      }
    })();
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link href={ROUTES.LAWYERS} className="text-sm text-indigo-600 hover:underline">
          ← Volver a abogados
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Nuevo abogado</h1>
        <p className="mt-1 text-slate-600">
          Se crea el usuario (asociado) con el correo y contraseña, y el perfil vinculado. La sede define la zona
          horaria y el rango en el que un cliente puede reservar.
        </p>
        <p className="mt-2 text-sm">
          <Link href={ROUTES.ADMIN_SEDES} className="text-indigo-600 hover:underline">
            Administrar sedes
          </Link>
        </p>
      </div>

      {err && <p className="text-sm text-rose-700">{err}</p>}

      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-slate-500">Email de acceso</span>
            <input
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-500">Contraseña (mín. 8)</span>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-slate-500">Nombre</span>
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-500">Apellido</span>
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-slate-500">País</span>
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-500">Ciudad</span>
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-slate-500">Dirección (opcional, consultorio / contacto)</span>
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-500">Sede de trabajo</span>
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={sedeId}
            onChange={(e) => setSedeId(e.target.value)}
            required
            disabled={sedes.length === 0}
          >
            {sedes.length === 0 ? (
              <option value="">No hay sedes — creá una primero</option>
            ) : (
              sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.timezone}
                </option>
              ))
            )}
          </select>
        </label>
        {specs.length > 0 && (
          <div>
            <p className="text-sm text-slate-500">Especialidades (opcional)</p>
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
        <button
          type="submit"
          disabled={saving || sedes.length === 0}
          className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {saving ? 'Guardando…' : 'Crear abogado'}
        </button>
      </form>
    </div>
  );
}

export default function NuevoAbogadoPage() {
  return (
    <RoleGate roles={[ROLES.ADMIN]}>
      <NuevoAbogadoContent />
    </RoleGate>
  );
}
