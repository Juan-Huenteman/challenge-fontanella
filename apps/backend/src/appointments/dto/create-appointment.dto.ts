import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty()
  @IsUUID()
  lawyerId: string;

  @ApiPropertyOptional({
    description: 'Solo admin/asociado. Usuario (rol USUARIO) existente: la cita queda a su nombre y en su listado',
  })
  @IsOptional()
  @IsUUID()
  clientUserId?: string;

  @ApiPropertyOptional()
  @ValidateIf((o) => !o.clientUserId)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  clientName?: string;

  @ApiPropertyOptional()
  @ValidateIf((o) => !o.clientUserId)
  @IsEmail()
  clientEmail?: string;

  @ApiProperty({ example: 'PRESENTIAL', description: 'Código en `appointment_types` (p. ej. PRESENTIAL, VIDEO_CALL, PHONE)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  type: string;

  @ApiPropertyOptional({ example: 'SCHEDULED', description: 'Código en `appointment_statuses`; default SCHEDULED' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  status?: string;

  @ApiProperty({ description: 'Fecha-hora inicio en UTC, ISO-8601' })
  @IsDateString()
  startsAtUtc: string;

  @ApiProperty()
  @IsDateString()
  endsAtUtc: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string;

  @ApiPropertyOptional({ description: 'Expediente del mismo cliente y con este abogado asignado' })
  @IsOptional()
  @IsUUID()
  expedienteId?: string;
}

export class UpdateAppointmentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  clientName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  clientEmail?: string;

  @ApiPropertyOptional({ example: 'PHONE' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  type?: string;

  @ApiPropertyOptional({ example: 'COMPLETED' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startsAtUtc?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endsAtUtc?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string;

  @ApiPropertyOptional({ nullable: true, description: 'Vincular expediente, o null para desvincular' })
  @IsOptional()
  @ValidateIf((o) => o.expedienteId != null)
  @IsUUID()
  expedienteId?: string | null;
}

export class UpdateAppointmentStatusDto {
  @ApiProperty({ example: 'CANCELLED', description: 'Código en `appointment_statuses`' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  status: string;
}
