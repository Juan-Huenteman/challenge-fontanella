'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { RoleGate } from '@/components/RoleGate';
import { WorkScheduleEditor } from '@/components/WorkScheduleEditor';
import { ROLES } from '@/lib/roles';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/constants/paths';
import { DEFAULT_WORK_SCHEDULE } from '@/lib/defaultWorkSchedule';
import {
  cloneWorkSchedule,
  isWorkScheduleValidForSave,
  normalizeWorkScheduleForEditor,
} from '@/lib/workScheduleUi';
import type { Sede, WorkSchedule } from '@/lib/types';

function AdminSedesContent() {
  const [list, setList] = useState<Sede[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [timezone, setTimezone] = useState('America/Argentina/Buenos_Aires');
  const [schedule, setSchedule] = useState<WorkSchedule>(() => cloneWorkSchedule(DEFAULT_WORK_SCHEDULE));

  const [editId, setEditId] = useState<string | null>(null);
  const [eName, setEName] = useState('');
  const [eAddress, setEAddress] = useState('');
  const [eTz, setETz] = useState('');
  const [eWorkSchedule, setEWorkSchedule] = useState<WorkSchedule>(() => cloneWorkSchedule(DEFAULT_WORK_SCHEDULE));

  const load = useCallback(async () => {
    setErr(null);
    try {
      const s = await api.sedes.list();
      setList(s);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const check = isWorkScheduleValidForSave(schedule);
    if (!check.ok) {
      setErr(check.message);
      return;
    }
    setErr(null);
    setSaving(true);
    void (async () => {
      try {
        await api.sedes.create({
          name: name.trim(),
          address: address.trim(),
          timezone: timezone.trim(),
          workSchedule: schedule,
        });
        setName('');
        setAddress('');
        setTimezone('America/Argentina/Buenos_Aires');
        setSchedule(cloneWorkSchedule(DEFAULT_WORK_SCHEDULE));
        setMsg('Sede creada');
        await load();
      } catch (ex) {
        setErr(ex instanceof Error ? ex.message : 'Error');
      } finally {
        setSaving(false);
      }
    })();
  };

  const startEdit = (s: Sede) => {
    setEditId(s.id);
    setEName(s.name);
    setEAddress(s.address);
    setETz(s.timezone);
    setEWorkSchedule(normalizeWorkScheduleForEditor(s.workSchedule));
  };

  const onSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId) return;
    const check = isWorkScheduleValidForSave(eWorkSchedule);
    if (!check.ok) {
      setErr(check.message);
      return;
    }
    setErr(null);
    setSaving(true);
    void (async () => {
      try {
        await api.sedes.update(editId, {
          name: eName.trim(),
          address: eAddress.trim(),
          timezone: eTz.trim(),
          workSchedule: eWorkSchedule,
        });
        setEditId(null);
        setMsg('Sede actualizada');
        await load();
      } catch (ex) {
        setErr(ex instanceof Error ? ex.message : 'Error');
      } finally {
        setSaving(false);
      }
    })();
  };

  const onDelete = (id: string) => {
    if (!globalThis.confirm('¿Eliminar esta sede? Solo si no hay abogados vinculados.')) return;
    void (async () => {
      try {
        await api.sedes.remove(id);
        setMsg('Sede eliminada');
        await load();
      } catch (ex) {
        setErr(ex instanceof Error ? ex.message : 'Error');
      }
    })();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sedes</h1>
          <p className="mt-1 text-slate-600">
            Zona horaria y horario de atención: los clientes solo pueden agendar dentro de estas ventanas; los
            abogados pueden cargar citas fuera de horario si hace falta.
          </p>
        </div>
        <Link
          href={ROUTES.LAWYERS_NEW}
          className="inline-flex justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50"
        >
          Nuevo abogado
        </Link>
      </div>

      {err && <p className="text-sm text-rose-700">{err}</p>}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}

      <form
        onSubmit={onCreate}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <h2 className="text-lg font-semibold">Alta de sede</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-slate-500">Nombre</span>
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-500">Zona IANA</span>
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              required
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-slate-500">Dirección</span>
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
        </label>
        <div>
          <p className="text-sm font-medium text-slate-800">Horario de atención</p>
          <div className="mt-2">
            <WorkScheduleEditor
              namePrefix="create"
              value={schedule}
              onChange={setSchedule}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="text-sm text-indigo-600 hover:underline"
            onClick={() => setSchedule(cloneWorkSchedule(DEFAULT_WORK_SCHEDULE))}
          >
            Restaurar plantilla Lun–Vie 9:00–18:00 (sábado y domingo cerrados)
          </button>
        </div>
        <div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            Crear sede
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="px-3 py-2">Nombre</th>
              <th className="px-3 py-2">Zona</th>
              <th className="px-3 py-2">Dirección</th>
              <th className="w-40 px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id} className="border-b border-slate-100">
                <td className="px-3 py-2 font-medium">{s.name}</td>
                <td className="px-3 py-2 text-slate-600">{s.timezone}</td>
                <td className="px-3 py-2 text-slate-600">{s.address}</td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    className="mr-2 text-indigo-600 hover:underline"
                    onClick={() => startEdit(s)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="text-rose-600 hover:underline"
                    onClick={() => onDelete(s.id)}
                  >
                    Borrar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editId && (
        <form
          onSubmit={onSaveEdit}
          className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4"
        >
          <h3 className="font-semibold text-indigo-900">Editar sede</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-slate-500">Nombre</span>
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={eName}
                onChange={(e) => setEName(e.target.value)}
                required
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-500">Zona IANA</span>
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={eTz}
                onChange={(e) => setETz(e.target.value)}
                required
              />
            </label>
          </div>
          <label className="block text-sm">
            <span className="text-slate-500">Dirección</span>
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={eAddress}
              onChange={(e) => setEAddress(e.target.value)}
              required
            />
          </label>
          <div>
            <p className="text-sm font-medium text-slate-800">Horario de atención</p>
            <div className="mt-2">
              <WorkScheduleEditor
                namePrefix="edit"
                value={eWorkSchedule}
                onChange={setEWorkSchedule}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
            >
              Guardar
            </button>
            <button
              type="button"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm"
              onClick={() => setEditId(null)}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function AdminSedesPage() {
  return (
    <RoleGate roles={[ROLES.ADMIN]}>
      <AdminSedesContent />
    </RoleGate>
  );
}
