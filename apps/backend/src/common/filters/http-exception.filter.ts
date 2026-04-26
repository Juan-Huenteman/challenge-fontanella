import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { resolveHttpTraceId } from '../http-trace.util';

type CorrelatedRequest = Request & { correlationId?: string };

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const req = ctx.getRequest<CorrelatedRequest>();

    const requestId = req?.correlationId ?? null;
    const errorRef = resolveHttpTraceId(req);
    if (!response.headersSent) {
      response.setHeader('X-Trace-Id', errorRef);
    }

    const isHttp = exception instanceof HttpException;
    const status = isHttp
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const body = isHttp
      ? exception.getResponse()
      : { message: 'Internal server error' };

    if (!isHttp) {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception)
      );
    }

    const payload =
      typeof body === 'string'
        ? { message: body }
        : (body as Record<string, unknown>);

    response.status(status).json({
      success: false,
      statusCode: status,
      ...payload,
      traceId: errorRef,
      requestId: requestId,
    });
  }
}
