'use client';

import Link from 'next/link';
import { ROUTES } from '@/lib/constants/paths';

type Props = {
  title: string;
  description?: string;
  referenceCode: string | null;
  onRetry?: () => void;
  showHomeLink?: boolean;
};

export function ErrorScreen({
  title,
  description = 'Ocurrió un error inesperado. Si el problema continúa, compartí el código con soporte.',
  referenceCode,
  onRetry,
  showHomeLink = true,
}: Props) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-10 text-center">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-3 text-sm text-slate-600">{description}</p>
      {referenceCode != null && referenceCode.length > 0 && (
        <p className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-800">
          <span className="text-slate-500">Código: </span>
          {referenceCode}
        </p>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Reintentar
          </button>
        )}
        {showHomeLink && (
          <Link
            href={ROUTES.HOME}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Ir al inicio
          </Link>
        )}
      </div>
    </div>
  );
}
