import { envDetectorSync, processDetectorSync } from '@opentelemetry/resources';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

let sdk: NodeSDK | null = null;

function isOtelConfigured(): boolean {
  if (process.env.OTEL_SDK_DISABLED === 'true') {
    return false;
  }
  const endpoint =
    process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT?.trim() ||
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim();
  return Boolean(endpoint);
}

/**
 * Inicializa OTLP y auto-instrumentación solo si hay endpoint OTLP en entorno.
 * Debe importarse al arranque, antes de NestFactory.
 */
export function initOtel(): void {
  if (sdk != null || !isOtelConfigured()) {
    return;
  }
  const serviceName = process.env.OTEL_SERVICE_NAME?.trim() || 'legal-appointments-api';
  sdk = new NodeSDK({
    serviceName,
    resourceDetectors: [envDetectorSync, processDetectorSync],
    mergeResourceWithDefaults: true,
    traceExporter: new OTLPTraceExporter(),
    instrumentations: [
      getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-nestjs-core': { enabled: true },
        '@opentelemetry/instrumentation-http': { enabled: true },
        '@opentelemetry/instrumentation-express': { enabled: true },
      }),
    ],
  });
  sdk.start();
}

export async function shutdownOtel(): Promise<void> {
  if (sdk == null) return;
  try {
    await sdk.shutdown();
  } finally {
    sdk = null;
  }
}
