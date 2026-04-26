import { redirect } from 'next/navigation';
import { calendarioUrl } from '@/lib/constants/paths';

/**
 * /appointments queda unificado con el calendario: listado en `/calendario?tab=list`.
 * Se conserva la ruta para enlaces viejos y filtros por query.
 */
function qv(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

export default function AppointmentsPage({
  searchParams,
}: {
  searchParams: { lawyerId?: string | string[]; status?: string | string[] };
}) {
  redirect(
    calendarioUrl({
      tab: 'list',
      lawyerId: qv(searchParams.lawyerId),
      status: qv(searchParams.status),
    })
  );
}
