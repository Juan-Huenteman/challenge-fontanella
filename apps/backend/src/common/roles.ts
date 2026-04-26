import { UserRole } from '../users/entities/user.entity';

export { UserRole };

export const ROLES = {
  ADMIN: UserRole.ADMIN,
  USUARIO: UserRole.USUARIO,
  ASOCIADO: UserRole.ASOCIADO,
} as const;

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
