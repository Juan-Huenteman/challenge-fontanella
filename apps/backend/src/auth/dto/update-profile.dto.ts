import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MinLength, ValidateIf } from 'class-validator';
import { IsIanaTimezone } from '../../common/decorators/is-iana-timezone.decorator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'America/Argentina/Buenos_Aires' })
  @IsOptional()
  @IsString()
  @IsIanaTimezone()
  preferredTimezone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(8)
  newPassword?: string;

  @ApiPropertyOptional({ description: 'Obligatoria si indicás una nueva contraseña' })
  @ValidateIf((o: UpdateProfileDto) => o.newPassword != null && String(o.newPassword).length > 0)
  @IsString()
  @IsNotEmpty()
  currentPassword?: string;
}
