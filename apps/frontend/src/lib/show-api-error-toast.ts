import { toast } from 'sonner';
import { HttpApiError, isHttpApiError } from './errors';

function referenceLine(e: HttpApiError): string | undefined {
  const parts: string[] = [];
  if (e.traceId) parts.push(`traceId: ${e.traceId}`);
  if (e.requestId) parts.push(`requestId: ${e.requestId}`);
  if (e.status) parts.push(`HTTP ${e.status}`);
  if (parts.length === 0) return undefined;
  return parts.join(' · ');
}

/** Muestra un toast con el mensaje de error y, si el backend lo envió, traza o referencia. */
export function showApiErrorToast(e: Error): void {
  if (typeof window === 'undefined') return;
  const message = e.message?.trim() || 'Error al comunicarse con el servidor';
  if (isHttpApiError(e)) {
    const ref = referenceLine(e);
    toast.error(message, {
      description: ref,
      duration: ref ? 14_000 : 7_000,
    });
  } else {
    toast.error(message, { duration: 7_000 });
  }
}
