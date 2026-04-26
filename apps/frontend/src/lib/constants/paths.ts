export const ROUTES = {
  /** Landing pública (estudio) */
  HOME: '/',
  /** Panel / inicio con sesión */
  APP_HOME: '/inicio',
  PERFIL: '/perfil',
  LOGIN: '/login',
  REGISTER: '/register',
  LAWYERS: '/lawyers',
  LAWYERS_NEW: '/lawyers/nuevo',
  lawyer: (id: string) => `/lawyers/${encodeURIComponent(id)}`,
  APPOINTMENTS: '/appointments',
  APPOINTMENTS_NEW: '/appointments/new',
  CALENDARIO: '/calendario',
  /** Detalle y edición de cita */
  cita: (id: string) => `/citas/${encodeURIComponent(id)}`,
  ADMIN_USUARIOS: '/admin/usuarios',
  ADMIN_SEDES: '/admin/sedes',
  EXPEDIENTES: '/expedientes',
  expediente: (id: string) => `/expedientes/${encodeURIComponent(id)}`,
} as const;

/** Misma ruta de calendario: `tab=list` muestra el listado de citas. */
export function calendarioUrl(opts?: {
  tab?: 'list';
  lawyerId?: string;
  status?: string;
}): string {
  const p = new URLSearchParams();
  if (opts?.tab === 'list') p.set('tab', 'list');
  if (opts?.lawyerId) p.set('lawyerId', opts.lawyerId);
  if (opts?.status) p.set('status', opts.status);
  const qs = p.toString();
  return qs ? `${ROUTES.CALENDARIO}?${qs}` : ROUTES.CALENDARIO;
}

export const API_PATHS = {
  AUTH_LOGIN: '/auth/login',
  AUTH_REGISTER: '/auth/register',
  AUTH_LOGOUT: '/auth/logout',
  AUTH_ME: '/auth/me',
  AUTH_PROFILE: '/auth/profile',
  ADMIN_USERS: '/admin/users',
  SPECIALTIES: '/specialties',
  LAWYERS: '/lawyers',
  LAWYERS_WITH_USER: '/lawyers/with-user',
  lawyer: (id: string) => `/lawyers/${encodeURIComponent(id)}`,
  SEDES: '/sedes',
  sede: (id: string) => `/sedes/${encodeURIComponent(id)}`,
  APPOINTMENTS: '/appointments',
  APPOINTMENTS_AVAILABLE_SLOTS: '/appointments/available-slots',
  appointment: (id: string) => `/appointments/${encodeURIComponent(id)}`,
  appointmentStatus: (id: string) => `/appointments/${encodeURIComponent(id)}/status`,
  EXPEDIENTES: '/expedientes',
  EXPEDIENTES_CLIENTES: '/expedientes/clientes',
  expediente: (id: string) => `/expedientes/${encodeURIComponent(id)}`,
  expedienteActividades: (id: string) => `/expedientes/${encodeURIComponent(id)}/actividades`,
} as const;
