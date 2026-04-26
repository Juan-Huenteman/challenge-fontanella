import type { AppointmentStatus, AppointmentType } from '@/lib/types';

export const APPOINTMENT_TYPE_LABEL: Record<AppointmentType, string> = {
  PRESENTIAL: 'Presencial',
  VIDEO_CALL: 'Videollamada',
  PHONE: 'Teléfono',
};

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Programada',
  CANCELLED: 'Cancelada',
  COMPLETED: 'Completada',
};
