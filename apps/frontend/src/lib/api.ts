import type {
  AdminUser,
  Appointment,
  AvailableSlotsResponse,
  ExpedienteDetail,
  ExpedienteListItem,
  Lawyer,
  MeUser,
  Specialty,
  Sede,
  WorkSchedule,
} from './types';
import { API_PATHS, ROUTES } from './constants/paths';
import { clearSession, sessionUserFromMe, setSessionUser } from './auth';
import type { StoredUser } from './types';
import { HttpApiError } from './errors';
import { showApiErrorToast } from './show-api-error-toast';

/** Respuesta HTTP (pueden faltar claves en respuestas antiguas). */
type AuthUserPayloadRaw = {
  id: string;
  email: string;
  role: string;
  lawyerId?: string | null;
  active?: boolean | null;
  preferredTimezone?: string | null;
};

const getBase = () => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

type JOpts = {
  public?: boolean;
  noRedirectOn401?: boolean;
  /** `false` evita el toast (p. ej. login/registro con error mostrado en el formulario). Default: se muestra. */
  toast?: boolean;
};

async function j<T>(path: string, init: RequestInit | null = null, opts: JOpts = {}): Promise<T> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const initHeaders =
    init != null && init.headers != null && typeof init.headers === 'object' && !Array.isArray(init.headers)
      ? (init.headers as Record<string, string>)
      : {};
  const res = await fetch(`${getBase()}${path}`, {
    ...(init != null ? init : {}),
    credentials: 'include',
    headers: { ...h, ...initHeaders },
    cache: 'no-store',
  });
  if (res.status === 401 && 'window' in globalThis && opts.public !== true) {
    clearSession();
    if (opts.noRedirectOn401 !== true) {
      globalThis.location.href = ROUTES.LOGIN;
    }
  }
  if (!res.ok) {
    let msg = res.statusText;
    let traceId: string | null = null;
    let requestId: string | null = null;
    try {
      const body = (await res.json()) as {
        message?: string | string[];
        traceId?: string | null;
        requestId?: string | null;
      };
      if (Array.isArray(body.message)) msg = body.message.join(', ');
      else if (body.message) msg = String(body.message);
      if (body.traceId != null && String(body.traceId).length > 0) {
        traceId = String(body.traceId);
      }
      if (body.requestId != null && String(body.requestId).length > 0) {
        requestId = String(body.requestId);
      }
    } catch {
      // cuerpo no JSON
    }
    const err = new HttpApiError(msg, res.status, traceId, requestId);
    if (opts.toast !== false) {
      const willRedirectToLoginOn401 =
        res.status === 401 && opts.noRedirectOn401 !== true && opts.public !== true;
      if (!willRedirectToLoginOn401) {
        showApiErrorToast(err);
      }
    }
    throw err;
  }
  if (res.status === 204) return null as T;
  return (await res.json()) as T;
}

function toAuthUser(u: AuthUserPayloadRaw): StoredUser {
  return {
    id: u.id,
    email: u.email,
    role: u.role as StoredUser['role'],
    lawyerId: u.lawyerId ?? null,
    active: u.active ?? null,
    preferredTimezone: u.preferredTimezone ?? 'America/Argentina/Buenos_Aires',
  };
}

export const api = {
  auth: {
    login: async (email: string, password: string) => {
      const r = await j<{ user: AuthUserPayloadRaw }>(
        API_PATHS.AUTH_LOGIN,
        { method: 'POST', body: JSON.stringify({ email, password }) },
        { public: true, toast: false }
      );
      setSessionUser(toAuthUser(r.user));
      return r;
    },
    register: async (email: string, password: string) => {
      const r = await j<{ user: AuthUserPayloadRaw }>(
        API_PATHS.AUTH_REGISTER,
        { method: 'POST', body: JSON.stringify({ email, password }) },
        { public: true, toast: false }
      );
      setSessionUser(toAuthUser(r.user));
      return r;
    },
    logout: async () => {
      try {
        await j<{ ok: boolean }>(API_PATHS.AUTH_LOGOUT, { method: 'POST' }, { public: true });
      } finally {
        clearSession();
      }
    },
    me: () => j<MeUser>(API_PATHS.AUTH_ME, {}, { noRedirectOn401: true }),
    updateProfile: (body: {
      preferredTimezone?: string;
      newPassword?: string;
      currentPassword?: string;
    }) =>
      j<MeUser>(API_PATHS.AUTH_PROFILE, { method: 'PATCH', body: JSON.stringify(body) }).then((me) => {
        setSessionUser(sessionUserFromMe(me));
        if ('window' in globalThis) {
          globalThis.window.dispatchEvent(new Event('la-session'));
        }
        return me;
      }),
  },
  admin: {
    listUsers: () => j<AdminUser[]>(API_PATHS.ADMIN_USERS),
    createUser: (body: {
      email: string;
      password: string;
      role: string;
      active?: boolean;
      lawyer?: {
        firstName: string;
        lastName: string;
        email: string;
        country: string;
        city: string;
        timezone: string;
        specialtyIds?: string[];
      };
    }) => j<AdminUser>(API_PATHS.ADMIN_USERS, { method: 'POST', body: JSON.stringify(body) }),
    updateUser: (
      id: string,
      body: {
        email?: string;
        password?: string;
        role?: string;
        active?: boolean;
        lawyer?: {
          firstName: string;
          lastName: string;
          email: string;
          country: string;
          city: string;
          timezone: string;
          specialtyIds?: string[];
        };
      }
    ) => j<AdminUser>(`${API_PATHS.ADMIN_USERS}/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  },
  specialties: {
    list: (opts?: { publicRequest?: boolean }) =>
      j<Specialty[]>(
        API_PATHS.SPECIALTIES,
        null,
        opts?.publicRequest === true ? { public: true } : {}
      ),
  },
  sedes: {
    list: () => j<Sede[]>(API_PATHS.SEDES),
    get: (id: string) => j<Sede>(API_PATHS.sede(id)),
    create: (body: { name: string; address: string; timezone: string; workSchedule: WorkSchedule }) =>
      j<Sede>(API_PATHS.SEDES, { method: 'POST', body: JSON.stringify(body) }),
    update: (
      id: string,
      body: Partial<{ name: string; address: string; timezone: string; workSchedule: WorkSchedule }>
    ) => j<Sede>(API_PATHS.sede(id), { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id: string) => j<void>(API_PATHS.sede(id), { method: 'DELETE' }),
  },
  lawyers: {
    list: (q?: { q?: string | null; specialtyIds?: string[] | null }) => {
      const p = new URLSearchParams();
      if (q?.q) p.set('q', q.q);
      if (q?.specialtyIds != null && q.specialtyIds.length) p.set('specialtyIds', q.specialtyIds.join(','));
      const s = p.toString();
      return j<Lawyer[]>(s ? `${API_PATHS.LAWYERS}?${s}` : API_PATHS.LAWYERS);
    },
    get: (id: string) => j<Lawyer>(API_PATHS.lawyer(id)),
    createWithUser: (body: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      country: string;
      city: string;
      address?: string;
      sedeId: string;
      specialtyIds?: string[];
    }) => j<Lawyer>(API_PATHS.LAWYERS_WITH_USER, { method: 'POST', body: JSON.stringify(body) }),
  },
  appointments: {
    list: (q?: { lawyerId?: string | null; from?: string; to?: string; status?: string | null }) => {
      const p = new URLSearchParams();
      if (q?.lawyerId != null && q.lawyerId !== '') p.set('lawyerId', String(q.lawyerId));
      if (q?.from) p.set('from', q.from);
      if (q?.to) p.set('to', q.to);
      if (q?.status) p.set('status', q.status);
      const s = p.toString();
      return j<Appointment[]>(s ? `${API_PATHS.APPOINTMENTS}?${s}` : API_PATHS.APPOINTMENTS);
    },
    get: (id: string) => j<Appointment>(API_PATHS.appointment(id)),
    availableSlots: (q: {
      lawyerId: string;
      date: string;
      clientUserId?: string;
      durationMinutes?: number;
    }) => {
      const p = new URLSearchParams();
      p.set('lawyerId', q.lawyerId);
      p.set('date', q.date);
      if (q.clientUserId) p.set('clientUserId', q.clientUserId);
      p.set('durationMinutes', String(q.durationMinutes ?? 30));
      return j<AvailableSlotsResponse>(`${API_PATHS.APPOINTMENTS_AVAILABLE_SLOTS}?${p.toString()}`);
    },
    create: (body: {
      lawyerId: string;
      type: string;
      startsAtUtc: string;
      endsAtUtc: string;
      notes: string | null;
      clientUserId?: string;
      clientName?: string;
      clientEmail?: string;
    }) => j<Appointment>(API_PATHS.APPOINTMENTS, { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: {
      clientName?: string;
      clientEmail?: string;
      type?: string;
      status?: string;
      startsAtUtc?: string;
      endsAtUtc?: string;
      notes?: string | null;
      expedienteId?: string | null;
    }) => j<Appointment>(API_PATHS.appointment(id), { method: 'PATCH', body: JSON.stringify(body) }),
    updateStatus: (id: string, status: string) =>
      j<Appointment>(API_PATHS.appointmentStatus(id), {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    remove: (id: string) => j<void>(API_PATHS.appointment(id), { method: 'DELETE' }),
  },
  expedientes: {
    list: () => j<ExpedienteListItem[]>(API_PATHS.EXPEDIENTES),
    listClientes: () =>
      j<{ id: string; email: string }[]>(API_PATHS.EXPEDIENTES_CLIENTES),
    get: (id: string) => j<ExpedienteDetail>(API_PATHS.expediente(id)),
    create: (body: {
      userId: string;
      title: string;
      description: string | null;
      lawyerIds: string[];
    }) =>
      j<ExpedienteListItem>(API_PATHS.EXPEDIENTES, { method: 'POST', body: JSON.stringify(body) }),
    addActividad: (id: string, body: { body: string }) =>
      j<unknown>(API_PATHS.expedienteActividades(id), {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },
};
