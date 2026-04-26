import { Appointment } from './entities/appointment.entity';

/** Formato JSON de la API: `type` y `status` son códigos (no anidado). */
export function toAppointmentResponse(a: Appointment) {
  return {
    id: a.id,
    lawyerId: a.lawyerId,
    clientName: a.clientName,
    clientEmail: a.clientEmail,
    type: a.appointmentType?.code as string,
    status: a.appointmentStatus?.code as string,
    startsAtUtc: a.startsAtUtc,
    endsAtUtc: a.endsAtUtc,
    notes: a.notes,
    bookedByUserId: a.bookedByUserId,
    expedienteId: a.expedienteId,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    lawyer: a.lawyer,
    expediente: a.expediente
      ? { id: a.expediente.id, title: a.expediente.title }
      : a.expediente,
  };
}

export type AppointmentApiRow = ReturnType<typeof toAppointmentResponse>;
