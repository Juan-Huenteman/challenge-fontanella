import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsIanaTimezone } from '../../common/decorators/is-iana-timezone.decorator';
import type { WorkSchedule } from '../../common/utils/work-schedule.util';

export class CreateSedeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  address: string;

  @ApiProperty({ example: 'America/Argentina/Buenos_Aires' })
  @IsString()
  @IsIanaTimezone()
  timezone: string;

  @ApiProperty({
    description: 'Claves 1-7 = lunes a domingo (weekday Luxon). Cada valor: ventanas {start,end} en HH:mm 24h',
    example: {
      '1': [{ start: '09:00', end: '18:00' }],
      '2': [{ start: '09:00', end: '18:00' }],
    },
  })
  @IsObject()
  workSchedule: WorkSchedule;
}

export class UpdateSedeDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsIanaTimezone()
  timezone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  workSchedule?: WorkSchedule;
}
