import type { UserRole } from './types';

export const ROLES: Record<'ADMIN' | 'USUARIO' | 'ASOCIADO', UserRole> = {
  ADMIN: 'ADMIN',
  USUARIO: 'USUARIO',
  ASOCIADO: 'ASOCIADO',
};

export function isAdmin(role: UserRole | null): boolean {
  return role === ROLES.ADMIN;
}

export function isAsociado(role: UserRole | null): boolean {
  return role === ROLES.ASOCIADO;
}

/** Rol USUARIO (cliente). */
export function isUser(role: UserRole | null): boolean {
  return role === ROLES.USUARIO;
}
