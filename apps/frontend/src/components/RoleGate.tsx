'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredUser, sessionUserFromMe, setSessionUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants/paths';
import type { UserRole } from '@/lib/types';

export function RoleGate({ roles, children }: { roles: UserRole[]; children: React.ReactNode }) {
  const router = useRouter();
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
          router.replace(ROUTES.LOGIN);
          setOk(false);
          return;
        }
      }
      if (!u || !roles.includes(u.role)) {
        router.replace(ROUTES.APP_HOME);
        setOk(false);
        return;
      }
      setOk(true);
    })();
  }, [router, roles]);

  if (ok === null || !ok) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center text-slate-500">
        {ok === null ? 'Cargando…' : 'Redirigiendo…'}
      </div>
    );
  }
  return <>{children}</>;
}
