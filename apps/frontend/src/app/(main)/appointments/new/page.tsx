import { Suspense } from 'react';
import Link from 'next/link';
import { calendarioUrl } from '@/lib/constants/paths';
import { NewAppointmentForm } from './NewAppointmentForm';

export default function NewAppointmentPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href={calendarioUrl({ tab: 'list' })}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          ← Volver
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Nueva cita</h1>
        <p className="mt-1 text-slate-600">
          Elegí la hora <strong>en el reloj del abogado</strong> (misma lógica que usás al coordinar
          con su estudio).
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-slate-500">Cargando formulario…</p>}>
        <NewAppointmentForm />
      </Suspense>
    </div>
  );
}
