import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TraceIdHeaderInterceptor } from './common/interceptors/trace-id-header.interceptor';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { AppointmentsModule } from './appointments/appointments.module';
import { LawyersModule } from './lawyers/lawyers.module';
import { SpecialtyModule } from './specialty/specialty.module';
import { ExpedientesModule } from './expedientes/expedientes.module';
import { SedesModule } from './sedes/sedes.module';
import { ENTITIES_GLOB, MIGRATIONS_GLOB } from './typeorm-globs';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    HealthModule,
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: parseInt(String(config.get('DB_PORT', 5432)), 10),
        username: config.get<string>('DB_USER', 'legal'),
        password: config.get<string>('DB_PASS', 'legal'),
        database: config.get<string>('DB_NAME', 'legal_appointments'),
        entities: [ENTITIES_GLOB],
        migrations: [MIGRATIONS_GLOB],
        migrationsRun: true,
        synchronize: false,
        logging: config.get('NODE_ENV') === 'development' ? ['error', 'schema'] : false,
      }),
    }),
    AuthModule,
    AdminModule,
    SpecialtyModule,
    LawyersModule,
    SedesModule,
    AppointmentsModule,
    ExpedientesModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: TraceIdHeaderInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
