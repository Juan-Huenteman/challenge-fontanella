'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser, sessionUserFromMe, setSessionUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    void (async () => {
      let u = getStoredUser();
      if (!u) {
        try {
          const me = await api.auth.me();
          setSessionUser(sessionUserFromMe(me));
          u = getStoredUser();
        } catch {
          router.replace(
            `${ROUTES.LOGIN}?from=${encodeURIComponent(pathname || ROUTES.APP_HOME)}`
          );
          setOk(false);
          return;
        }
      }
      if (u) setOk(true);
    })();
  }, [router, pathname]);

  if (ok === null || ok === false) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-slate-500">
        {ok === null ? 'Cargando…' : 'Redirigiendo al login…'}
      </div>
    );
  }
  return <>{children}</>;
}
