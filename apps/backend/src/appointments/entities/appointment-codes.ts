/** Códigos por defecto; definición extendible en tablas `appointment_types` y `appointment_statuses`. */
export const APPOINTMENT_TYPE_CODES = ['PRESENTIAL', 'VIDEO_CALL', 'PHONE'] as const;
export const APPOINTMENT_STATUS_CODES = ['SCHEDULED', 'CANCELLED', 'COMPLETED'] as const;
export type AppointmentTypeCode = (typeof APPOINTMENT_TYPE_CODES)[number];
export type AppointmentStatusCode = (typeof APPOINTMENT_STATUS_CODES)[number];

export const DEFAULT_APPOINTMENT_STATUS: AppointmentStatusCode = 'SCHEDULED';
