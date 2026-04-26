'use client';

import { useEffect } from 'react';
import { referenceCodeFromError, isHttpApiError } from '@/lib/errors';
import { ErrorScreen } from '@/components/ErrorScreen';

export default function AppErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string; traceId?: string; requestId?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.error(error);
    }
  }, [error]);

  const ref = referenceCodeFromError(error);
  const title = isHttpApiError(error) ? 'No se pudo completar la acción' : 'Algo salió mal';

  return <ErrorScreen title={title} referenceCode={ref} onRetry={reset} showHomeLink />;
}
