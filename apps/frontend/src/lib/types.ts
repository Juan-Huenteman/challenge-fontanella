export type UserRole = 'ADMIN' | 'USUARIO' | 'ASOCIADO';

export type StoredUser = {
  id: string;
  email: string;
  role: UserRole;
  lawyerId: string | null;
  active: boolean | null;
  /** IANA, p. ej. America/Argentina/Buenos_Aires */
  preferredTimezone: string;
};

export type AppointmentType = 'PRESENTIAL' | 'VIDEO_CALL' | 'PHONE';
export type AppointmentStatus = 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';

export interface Specialty {
  id: string;
  name: string;
}

export type WorkSchedule = Record<string, { start: string; end: string }[] | undefined>;

export interface Sede {
  id: string;
  name: string;
  address: string;
  timezone: string;
  workSchedule: WorkSchedule;
  createdAt: string;
  updatedAt: string;
}

export interface Lawyer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  country: string;
  city: string;
  timezone: string;
  address?: string | null;
  sedeId?: string | null;
  sede?: Sede | null;
  specialties?: Specialty[];
  createdAt: string;
  updatedAt: string;
}

export type AvailableSlotsReason = 'NO_SEDE' | 'NO_WINDOWS' | 'FULL' | null;

export interface AvailableSlotsResponse {
  lawyerId: string;
  date: string;
  wallClockTimezone: string;
  durationMinutes: number;
  slots: string[];
  reason: AvailableSlotsReason;
}

export type ExpedienteRef = { id: string; title: string };

export interface Appointment {
  id: string;
  lawyerId: string;
  clientName: string;
  clientEmail: string;
  type: AppointmentType;
  status: AppointmentStatus;
  startsAtUtc: string;
  endsAtUtc: string;
  notes: string | null;
  bookedByUserId?: string | null;
  expedienteId?: string | null;
  createdAt: string;
  updatedAt: string;
  lawyer?: Lawyer;
  expediente?: ExpedienteRef | null;
}

export interface AdminUser {
  id: string;
  email: string;
  role: UserRole;
  active: boolean;
  preferredTimezone: string;
  lawyerId: string | null;
  createdAt: string;
}

export interface MeUser {
  id: string;
  email: string;
  role: UserRole;
  active: boolean;
  lawyerId: string | null;
  preferredTimezone: string;
}

export interface ExpedienteListItem {
  id: string;
  title: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; email: string; role: string } | null;
  lawyers?: { id: string; firstName: string; lastName: string; email: string }[];
}

export interface ExpedienteDetail extends ExpedienteListItem {
  actividades: {
    id: string;
    body: string;
    createdAt: string;
    authorLawyerId?: string;
    author: { firstName: string; lastName: string } | null;
  }[];
  citasConCliente?: {
    ultima: {
      id: string;
      startsAtUtc: string;
      endsAtUtc: string;
      status: string;
      type: string;
    } | null;
    proxima: {
      id: string;
      startsAtUtc: string;
      endsAtUtc: string;
      status: string;
      type: string;
    } | null;
  };
}
