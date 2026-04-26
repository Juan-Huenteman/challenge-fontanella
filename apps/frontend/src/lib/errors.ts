export class HttpApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly traceId: string | null,
    public readonly requestId: string | null
  ) {
    super(message);
    this.name = 'HttpApiError';
    Object.setPrototypeOf(this, HttpApiError.prototype);
  }
}

export function isHttpApiError(e: unknown): e is HttpApiError {
  return e instanceof HttpApiError;
}

export function referenceCodeFromError(
  e: Error & { digest?: string; traceId?: string; requestId?: string }
): string | null {
  if (isHttpApiError(e)) {
    return e.traceId ?? e.requestId?.replace(/-/g, '') ?? null;
  }
  if (typeof e.digest === 'string' && e.digest.length > 0) {
    return e.digest;
  }
  if (typeof e.traceId === 'string' && e.traceId.length > 0) {
    return e.traceId;
  }
  return null;
}

/** Útil en `catch` de formularios o handlers que no usan el error boundary. */
export function userFacingReference(e: unknown): string | null {
  if (isHttpApiError(e)) {
    return e.traceId ?? e.requestId?.replace(/-/g, '') ?? null;
  }
  if (e instanceof Error) {
    return referenceCodeFromError(e);
  }
  return null;
}
