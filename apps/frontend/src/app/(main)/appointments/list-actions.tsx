'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { isUser } from '@/lib/roles';
import type { UserRole } from '@/lib/types';

/**
 * Menú ⋮ con acciones permitidas (cambio de estado / eliminar) según rol.
 */
export function AppointmentsListActions({
  id,
  currentStatus,
}: {
  id: string;
  currentStatus: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const role: UserRole | null = getStoredUser()?.role ?? null;
  const isClient = isUser(role);

  const canComplete = !isClient && currentStatus === 'SCHEDULED';
  const canCancel = currentStatus === 'SCHEDULED';
  const canDelete = currentStatus === 'CANCELLED';

  const hasMenu = canComplete || canCancel || canDelete;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const run = async (fn: () => Promise<unknown>) => {
    setLoading(true);
    setOpen(false);
    try {
      await fn();
      if ('window' in globalThis) globalThis.location.reload();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  if (!hasMenu) {
    return <span className="text-slate-400">—</span>;
  }

  return (
    <div className="relative flex justify-end" ref={wrapRef}>
      <button
        type="button"
        disabled={loading}
        aria-label="Más acciones"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
      >
        <span className="text-lg font-bold leading-none">⋮</span>
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-20 mt-1 min-w-[13rem] rounded-lg border border-slate-200 bg-white py-1 text-left shadow-md"
          role="menu"
        >
          {canComplete && (
            <button
              type="button"
              role="menuitem"
              className="block w-full px-3 py-2 text-left text-sm text-slate-800 hover:bg-slate-50"
              onClick={() => run(() => api.appointments.updateStatus(id, 'COMPLETED'))}
            >
              Completar
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              role="menuitem"
              className="block w-full px-3 py-2 text-left text-sm text-slate-800 hover:bg-slate-50"
              onClick={() => run(() => api.appointments.updateStatus(id, 'CANCELLED'))}
            >
              Cancelar
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              role="menuitem"
              className="block w-full px-3 py-2 text-left text-sm text-slate-800 hover:bg-slate-50"
              onClick={() => run(() => api.appointments.remove(id))}
            >
              Eliminar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
