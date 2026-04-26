'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';
import { ROLES } from '@/lib/roles';
import type { UserRole } from '@/lib/types';

const NAV: { href: string; label: string; roles: UserRole[] }[] = [
  { href: ROUTES.APP_HOME, label: 'Inicio', roles: [ROLES.ADMIN, ROLES.USUARIO, ROLES.ASOCIADO] },
  { href: ROUTES.PERFIL, label: 'Perfil', roles: [ROLES.ADMIN, ROLES.USUARIO, ROLES.ASOCIADO] },
  { href: ROUTES.LAWYERS, label: 'Abogados', roles: [ROLES.ADMIN] },
  { href: ROUTES.CALENDARIO, label: 'Calendario', roles: [ROLES.ADMIN, ROLES.USUARIO, ROLES.ASOCIADO] },
  { href: ROUTES.EXPEDIENTES, label: 'Expedientes', roles: [ROLES.ADMIN, ROLES.USUARIO, ROLES.ASOCIADO] },
  { href: ROUTES.ADMIN_USUARIOS, label: 'Usuarios', roles: [ROLES.ADMIN] },
  { href: ROUTES.ADMIN_SEDES, label: 'Sedes', roles: [ROLES.ADMIN] },
];

function navItemsForRole(role: UserRole | null): typeof NAV {
  if (!role) return [];
  return NAV.filter((i) => i.roles.includes(role));
}

const navBtn =
  'rounded-lg px-2 py-1.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900';
const ctaNav =
  'rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500';

export function ShellNav() {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = pathname === ROUTES.LOGIN || pathname === ROUTES.REGISTER;
  const isLanding = pathname === ROUTES.HOME;
  const [isAuthed, setIsAuthed] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);

  const sync = () => {
    setIsAuthed(!!getStoredUser());
    setRole(getStoredUser()?.role ?? null);
  };

  useEffect(() => {
    sync();
  }, [pathname]);

  useEffect(() => {
    if (!('window' in globalThis)) return;
    const onSession = () => sync();
    window.addEventListener('la-session', onSession);
    return () => window.removeEventListener('la-session', onSession);
  }, []);

  const items = useMemo(() => navItemsForRole(role), [role]);

  if (isAuthPage) {
    return null;
  }

  if (isLanding && !isAuthed) {
    return (
      <nav className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
        <Link href={ROUTES.LOGIN} className={navBtn}>
          Entrar
        </Link>
        <Link href={ROUTES.REGISTER} className={navBtn}>
          Crear cuenta
        </Link>
        <Link
          href={`${ROUTES.REGISTER}?from=${encodeURIComponent(ROUTES.APPOINTMENTS_NEW)}`}
          className={ctaNav}
        >
          Cita sin cargo
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex flex-wrap items-center justify-end gap-1 text-sm sm:gap-2">
      {isAuthed && isLanding && (
        <Link href={ROUTES.APP_HOME} className={navBtn}>
          Ir al panel
        </Link>
      )}
      {isAuthed &&
        items.map((item) => (
          <Link key={item.href} href={item.href} className={navBtn}>
            {item.label}
          </Link>
        ))}
      {isAuthed && (
        <button
          type="button"
          onClick={() => {
            void (async () => {
              await api.auth.logout();
              router.push(ROUTES.HOME);
              router.refresh();
            })();
          }}
          className="rounded-lg px-2 py-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          Salir
        </button>
      )}
    </nav>
  );
}
