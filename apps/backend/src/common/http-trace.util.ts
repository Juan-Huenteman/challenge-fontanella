import { context, trace } from '@opentelemetry/api';
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';

const INVALID_TRACE = '00000000000000000000000000000000';

type Correlated = Request & { correlationId?: string };

/**
 * Trace id W3C/OTel (32 hex) del span activo, si existe y OTLP/HTTP está trazando el request.
 */
export function getActiveOtelTraceId(): string | null {
  const sc = trace.getSpan(context.active())?.spanContext();
  if (sc != null && sc.traceId != null && sc.traceId.length > 0 && sc.traceId !== INVALID_TRACE) {
    return sc.traceId;
  }
  return null;
}

/**
 * Valor a exponer en cabecera `X-Trace-Id` y cuerpos de error: prioriza el trace OTel, si no el UUID de correlación.
 */
export function resolveHttpTraceId(req: Correlated | Request): string {
  const otel = getActiveOtelTraceId();
  if (otel != null) {
    return otel;
  }
  const c = (req as Correlated).correlationId;
  if (typeof c === 'string' && c.length > 0) {
    return c.replace(/-/g, '');
  }
  return randomUUID().replace(/-/g, '');
}
