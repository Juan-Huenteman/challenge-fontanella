'use client';

import { useEffect } from 'react';
import { api } from '@/lib/api';
import { getStoredUser, sessionUserFromMe, setSessionUser } from '@/lib/auth';

export function SessionHydrate() {
  useEffect(() => {
    if (getStoredUser()) return;
    void (async () => {
      try {
        const me = await api.auth.me();
        setSessionUser(sessionUserFromMe(me));
        if ('window' in globalThis) {
          window.dispatchEvent(new Event('la-session'));
        }
      } catch {
        // 401: api redirige al login
      }
    })();
  }, []);
  return null;
}
