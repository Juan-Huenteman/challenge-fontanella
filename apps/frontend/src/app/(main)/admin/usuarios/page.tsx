'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { RoleGate } from '@/components/RoleGate';
import { ROLES } from '@/lib/roles';
import type { AdminUser, Lawyer, Specialty, UserRole } from '@/lib/types';

const ROLE_OPTIONS: { v: UserRole; label: string }[] = [
  { v: ROLES.ADMIN, label: 'Administrador' },
  { v: ROLES.USUARIO, label: 'Usuario' },
  { v: ROLES.ASOCIADO, label: 'Asociado (perfil de abogado en la misma alta)' },
];

function lawyerLabel(lawyers: Lawyer[], lawyerId: string | null) {
  if (lawyerId == null) return '—';
  const l = lawyers.find((x) => x.id === lawyerId);
  return l ? `${l.firstName} ${l.lastName}` : `#${lawyerId}`;
}

function AdminUsuariosContent() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [specs, setSpecs] = useState<Specialty[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [cEmail, setCEmail] = useState('');
  const [cPass, setCPass] = useState('');
  const [cRole, setCRole] = useState<UserRole>(ROLES.USUARIO);
  const [cActive, setCActive] = useState(true);

  const [cLf, setCLf] = useState('');
  const [cLl, setCLl] = useState('');
  const [cLmail, setCLmail] = useState('');
  const [cCountry, setCCountry] = useState('');
  const [cCity, setCCity] = useState('');
  const [cTz, setCTz] = useState('America/Argentina/Buenos_Aires');
  const [cSpec, setCSpec] = useState<Record<string, boolean>>({});

  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [u, l, s] = await Promise.all([api.admin.listUsers(), api.lawyers.list(), api.specialties.list()]);
      setUsers(u);
      setLawyers(l);
      setSpecs(s);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error al cargar');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    setSaving(true);
    try {
      if (cRole === ROLES.ASOCIADO) {
        if (!!cLf && !!cLl && !!cLmail && !!cCountry && !!cCity && !!cTz) {
          // ok
        } else {
          setErr('Completá nombre, apellido, email del perfil, país, ciudad y zona horaria');
          return;
        }
      }
      const body: Parameters<typeof api.admin.createUser>[0] = {
        email: cEmail.trim(),
        password: cPass,
        role: cRole,
        active: cActive,
      };
      if (cRole === ROLES.ASOCIADO) {
        const specialtyIds = Object.entries(cSpec)
          .filter(([, v]) => v)
          .map(([k]) => k);
        body.lawyer = {
          firstName: cLf.trim(),
          lastName: cLl.trim(),
          email: cLmail.trim(),
          country: cCountry.trim(),
          city: cCity.trim(),
          timezone: cTz.trim(),
          ...(specialtyIds.length > 0 ? { specialtyIds } : {}),
        };
      }
      await api.admin.createUser(body);
      setMsg('Usuario creado');
      setCEmail('');
      setCPass('');
      setCRole('USUARIO');
      setCActive(true);
      setCLf('');
      setCLl('');
      setCLmail('');
      setCCountry('');
      setCCity('');
      setCTz('America/Argentina/Buenos_Aires');
      setCSpec({});
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error al crear');
    } finally {
      setSaving(false);
    }
  };

  const patchRow = async (u: AdminUser) => {
    setMsg(null);
    setErr(null);
    setSaving(true);
    try {
      const roleEl = document.getElementById(
        `role-${u.id}`
      ) as HTMLSelectElement | null;
      const activeEl = document.getElementById(
        `active-${u.id}`
      ) as HTMLInputElement | null;
      const role = (roleEl?.value ?? u.role) as UserRole;
      const active = activeEl?.checked ?? u.active;
      await api.admin.updateUser(u.id, { role, active });
      setMsg('Cambios guardados');
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Usuarios</h1>
        <p className="mt-1 text-slate-600">
          Altas, roles y baja lógica. Un asociado se crea con su perfil de abogado; el vínculo no se reasigna desde
          esta tabla.
        </p>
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

      <form
        onSubmit={create}
        className="max-w-2xl space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold">Nuevo usuario</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm text-slate-600">Correo (acceso)</label>
            <input
              className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              type="email"
              value={cEmail}
              onChange={(e) => setCEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-sm text-slate-600">Contraseña</label>
            <input
              className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              type="password"
              value={cPass}
              onChange={(e) => setCPass(e.target.value)}
              minLength={8}
              required
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm text-slate-600">Rol</label>
            <select
              className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={cRole}
              onChange={(e) => setCRole(e.target.value as UserRole)}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.v} value={r.v}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {cRole === ROLES.ASOCIADO && (
          <div className="space-y-3 border-t border-slate-200 pt-3">
            <p className="text-sm font-medium text-slate-800">Perfil de abogado (obligatorio)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm text-slate-600">Nombre</label>
                <input
                  className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={cLf}
                  onChange={(e) => setCLf(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-sm text-slate-600">Apellido</label>
                <input
                  className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={cLl}
                  onChange={(e) => setCLl(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <label className="text-sm text-slate-600">Email de contacto (público)</label>
              <input
                className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                type="email"
                value={cLmail}
                onChange={(e) => setCLmail(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm text-slate-600">País</label>
                <input
                  className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={cCountry}
                  onChange={(e) => setCCountry(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-sm text-slate-600">Ciudad</label>
                <input
                  className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={cCity}
                  onChange={(e) => setCCity(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <label className="text-sm text-slate-600">Zona horaria (IANA)</label>
              <input
                className="mt-0.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={cTz}
                onChange={(e) => setCTz(e.target.value)}
                required
                placeholder="America/Argentina/Buenos_Aires"
              />
            </div>
            {specs.length > 0 && (
              <fieldset className="text-sm">
                <legend className="text-slate-600">Especialidades (opcional)</legend>
                <div className="mt-1 flex max-h-32 flex-col flex-wrap gap-1">
                  {specs.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-slate-800">
                      <input
                        type="checkbox"
                        checked={cSpec[s.id] ?? false}
                        onChange={(e) =>
                          setCSpec((prev) => ({ ...prev, [s.id]: e.target.checked }))
                        }
                      />
                      {s.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        )}
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={cActive} onChange={(e) => setCActive(e.target.checked)} />
          Cuenta activa
        </label>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {saving ? '…' : 'Crear'}
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2">Correo</th>
              <th className="px-3 py-2">Huso preferido</th>
              <th className="px-3 py-2">Rol</th>
              <th className="px-3 py-2">Activo</th>
              <th className="px-3 py-2">Perfil abogado</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-100">
                <td className="px-3 py-2 tabular-nums text-slate-500">{u.id}</td>
                <td className="px-3 py-2 text-slate-800">{u.email}</td>
                <td className="px-3 py-2 max-w-[10rem] truncate text-slate-600" title={u.preferredTimezone}>
                  {u.preferredTimezone ?? '—'}
                </td>
                <td className="px-3 py-2">
                  <select
                    id={`role-${u.id}`}
                    defaultValue={u.role}
                    className="rounded border border-slate-300 bg-white px-2 py-1"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option
                        key={r.v}
                        value={r.v}
                        disabled={r.v === ROLES.ASOCIADO && u.role !== ROLES.ASOCIADO}
                        title={
                          r.v === ROLES.ASOCIADO && u.role !== ROLES.ASOCIADO
                            ? 'Dá de alta un asociado con el formulario (incluye perfil)'
                            : ''
                        }
                      >
                        {r.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    id={`active-${u.id}`}
                    type="checkbox"
                    defaultChecked={u.active}
                  />
                </td>
                <td className="px-3 py-2 text-slate-700">{lawyerLabel(lawyers, u.lawyerId)}</td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    onClick={() => void patchRow(u)}
                    className="rounded bg-slate-900 px-2 py-1 text-xs text-white hover:bg-slate-800"
                    disabled={saving}
                  >
                    Guardar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminUsuariosPage() {
  return (
    <RoleGate roles={[ROLES.ADMIN]}>
      <AdminUsuariosContent />
    </RoleGate>
  );
}
