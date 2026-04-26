'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getStoredUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';
import { SessionHydrate } from './SessionHydrate';
import { ShellNav } from './ShellNav';

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === ROUTES.HOME;
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    const sync = () => setAuthed(!!getStoredUser());
    sync();
    if (!('window' in globalThis)) return;
    window.addEventListener('la-session', sync);
    return () => window.removeEventListener('la-session', sync);
  }, []);

  const brandHref = authed ? ROUTES.APP_HOME : ROUTES.HOME;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <SessionHydrate />
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href={brandHref} className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-600" aria-hidden />
            <div>
              <p className="text-sm font-semibold tracking-tight">Fontanella Abogados</p>
              <p className="text-xs text-slate-500">
                {isLanding ? 'Confianza, claridad, resultados' : 'Citas y calendario'}
              </p>
            </div>
          </Link>
          <ShellNav />
        </div>
      </header>
      <main
        className={
          isLanding
            ? 'w-full'
            : 'mx-auto max-w-6xl px-4 py-8 sm:px-6'
        }
      >
        {children}
      </main>
    </div>
  );
}
