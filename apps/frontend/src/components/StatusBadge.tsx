import type { AppointmentStatus, AppointmentType } from '@/lib/types';
import { APPOINTMENT_STATUS_LABEL, APPOINTMENT_TYPE_LABEL } from '@/lib/appointment-labels';

const statusMap: Record<AppointmentStatus, { label: string; className: string }> = {
  SCHEDULED: { label: APPOINTMENT_STATUS_LABEL.SCHEDULED, className: 'bg-sky-100 text-sky-800 ring-sky-600/20' },
  CANCELLED: { label: APPOINTMENT_STATUS_LABEL.CANCELLED, className: 'bg-rose-100 text-rose-800 ring-rose-600/20' },
  COMPLETED: { label: APPOINTMENT_STATUS_LABEL.COMPLETED, className: 'bg-emerald-100 text-emerald-800 ring-emerald-600/20' },
};

const typeMap: Record<AppointmentType, { label: string; className: string }> = {
  PRESENTIAL: { label: APPOINTMENT_TYPE_LABEL.PRESENTIAL, className: 'bg-violet-100 text-violet-800' },
  VIDEO_CALL: { label: APPOINTMENT_TYPE_LABEL.VIDEO_CALL, className: 'bg-amber-100 text-amber-800' },
  PHONE: { label: APPOINTMENT_TYPE_LABEL.PHONE, className: 'bg-cyan-100 text-cyan-800' },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const c = statusMap[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${c.className}`}
    >
      {c.label}
    </span>
  );
}

export function TypeBadge({ type }: { type: AppointmentType }) {
  const c = typeMap[type];
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${c.className}`}>
      {c.label}
    </span>
  );
}
