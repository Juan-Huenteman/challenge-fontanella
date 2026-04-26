import type { MeUser, StoredUser } from './types';

const USER_KEY = 'la_user';
const DEFAULT_TZ = 'America/Argentina/Buenos_Aires';

export function sessionUserFromMe(me: MeUser): StoredUser {
  return {
    id: me.id,
    email: me.email,
    role: me.role,
    lawyerId: me.lawyerId ?? null,
    active: me.active ?? null,
    preferredTimezone: me.preferredTimezone ?? DEFAULT_TZ,
  };
}

let memoryUser: StoredUser | null = null;

function persistUser(user: StoredUser | null) {
  memoryUser = user;
  if (!('window' in globalThis)) return;
  if (user) {
    try {
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
  } else {
    sessionStorage.removeItem(USER_KEY);
  }
}

function loadPersistedUser(): void {
  if (!('window' in globalThis) || memoryUser) return;
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<StoredUser> & Pick<StoredUser, 'id' | 'email' | 'role'>;
      memoryUser = {
        id: p.id,
        email: p.email,
        role: p.role,
        lawyerId: p.lawyerId ?? null,
        active: p.active ?? null,
        preferredTimezone: p.preferredTimezone ?? DEFAULT_TZ,
      };
    }
  } catch {
    // ignore
  }
}

export function getStoredUser(): StoredUser | null {
  if (!('window' in globalThis)) return null;
  loadPersistedUser();
  return memoryUser;
}

export function setSessionUser(user: StoredUser) {
  persistUser(user);
}

export function clearSession() {
  persistUser(null);
}
