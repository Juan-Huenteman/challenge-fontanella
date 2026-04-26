import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { map } from 'rxjs/operators';
import { resolveHttpTraceId } from '../http-trace.util';

@Injectable()
export class TraceIdHeaderInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const res = context.switchToHttp().getResponse<Response>();
    const req = context.switchToHttp().getRequest<Request>();
    return next.handle().pipe(
      map((data) => {
        if (!res.headersSent) {
          res.setHeader('X-Trace-Id', resolveHttpTraceId(req));
        }
        return data;
      })
    );
  }
}
