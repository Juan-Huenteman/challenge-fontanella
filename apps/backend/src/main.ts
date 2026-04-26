import './tracing/register';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { shutdownOtel } from './tracing/otel';

type Correlated = Request & { correlationId: string };

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const httpApp = app.getHttpAdapter().getInstance() as {
    use: (m: (req: Correlated, res: Response, next: NextFunction) => void) => void;
  };
  httpApp.use((req, res, next) => {
    if (!req.correlationId) {
      req.correlationId = randomUUID();
    }
    res.setHeader('X-Request-Id', req.correlationId);
    next();
  });

  app.use(cookieParser());

  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
    exposedHeaders: ['X-Request-Id', 'X-Trace-Id'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    })
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const config = new DocumentBuilder()
    .setTitle('Legal Appointments API')
    .setDescription('Gestión de citas legales (UTC en almacenamiento, timezone IANA en abogado)')
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'Bearer')
    .addCookieAuth('access_token', {
      type: 'apiKey',
      in: 'cookie',
      name: 'access_token',
    })
    .addTag('auth', 'Autenticación')
    .addTag('admin', 'Administración')
    .addTag('expedientes', 'Expedientes')
    .addTag('lawyers', 'Abogados')
    .addTag('appointments', 'Citas')
    .addTag('specialties', 'Especialidades')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = parseInt(process.env.PORT || '3001', 10);
  await app.listen(port);

  const shutdown = async () => {
    try {
      await app.close();
    } catch {
      // ignore
    }
    await shutdownOtel();
    process.exit(0);
  };
  process.once('SIGTERM', () => void shutdown());
  process.once('SIGINT', () => void shutdown());
}

void bootstrap();
