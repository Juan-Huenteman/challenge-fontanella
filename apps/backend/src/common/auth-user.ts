import { User } from '../users/entities/user.entity';

/** Usuario resuelto por JWT: `lawyerId` siempre presente (null si no aplica). */
export type AuthedUser = User & { lawyerId: string | null };
