import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuthedUser } from '../common/auth-user';
import { ROLES } from '../common/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { LawyersService } from './lawyers.service';
import { CreateLawyerDto, UpdateLawyerDto } from './dto/create-lawyer.dto';
import { CreateLawyerWithUserDto } from './dto/create-lawyer-with-user.dto';

@ApiTags('lawyers')
@ApiBearerAuth('Bearer')
@Controller('lawyers')
export class LawyersController {
  constructor(private readonly lawyers: LawyersService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false, description: 'Buscar por nombre o email' })
  @ApiQuery({ name: 'specialtyIds', required: false, description: 'IDs de especialidad separados por coma' })
  @ApiOperation({ summary: 'Listar abogados (filtrar según permisos y búsqueda)' })
  findAll(
    @Req() req: { user: AuthedUser },
    @Query('q') q?: string,
    @Query('specialtyIds') specialtyIds?: string
  ) {
    return this.lawyers.findAll(req.user, { q, specialtyIds });
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user: AuthedUser }
  ) {
    return this.lawyers.findOneForUser(id, req.user);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Crear abogado (admin)' })
  create(@Body() dto: CreateLawyerDto) {
    return this.lawyers.create(dto);
  }

  @Post('with-user')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Crear usuario asociado + perfil (email, contraseña, sede)' })
  createWithUser(@Body() dto: CreateLawyerWithUserDto) {
    return this.lawyers.createWithUser(dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLawyerDto) {
    return this.lawyers.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.lawyers.remove(id);
  }
}
