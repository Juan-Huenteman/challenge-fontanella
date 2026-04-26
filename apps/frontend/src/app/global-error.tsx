'use client';

import { referenceCodeFromError, isHttpApiError } from '@/lib/errors';
import { ErrorScreen } from '@/components/ErrorScreen';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string; traceId?: string; requestId?: string };
  reset: () => void;
}) {
  const ref = referenceCodeFromError(error);
  const title = isHttpApiError(error) ? 'Error' : 'Error al cargar la aplicación';

  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 font-sans antialiased">
        <ErrorScreen
          title={title}
          description="Error en el layout principal. Podés reintentar o volver al inicio."
          referenceCode={ref}
          onRetry={reset}
        />
      </body>
    </html>
  );
}
