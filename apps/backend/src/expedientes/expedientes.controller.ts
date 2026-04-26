import { Body, Controller, Get, Param, Post, Request, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthedUser } from '../common/auth-user';
import { ROLES } from '../common/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ExpedientesService } from './expedientes.service';
import { AddActividadDto, CreateExpedienteDto } from './dto/expediente.dto';

@ApiTags('expedientes')
@ApiBearerAuth('Bearer')
@Controller('expedientes')
export class ExpedientesController {
  constructor(private readonly expedientes: ExpedientesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar expedientes visibles según rol' })
  list(@Request() req: { user: AuthedUser }) {
    return this.expedientes.listForUser(req.user);
  }

  @Get('clientes')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN, ROLES.ASOCIADO)
  @ApiOperation({ summary: 'Usuarios (clientes) para asignar expediente' })
  listClientes() {
    return this.expedientes.listClienteUserOptions();
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN, ROLES.ASOCIADO)
  @ApiOperation({ summary: 'Crear expediente y asignar abogados' })
  create(
    @Request() req: { user: AuthedUser },
    @Body() dto: CreateExpedienteDto
  ) {
    return this.expedientes.create(dto, req.user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle: actividades; abogado asignado: última y próxima cita con el usuario' })
  getOne(
    @Request() req: { user: AuthedUser },
    @Param('id', new ParseUUIDPipe()) id: string
  ) {
    return this.expedientes.getOne(id, req.user);
  }

  @Post(':id/actividades')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN, ROLES.ASOCIADO)
  @ApiOperation({ summary: 'Agregar actividad (abogado asignado o admin)' })
  addAct(
    @Request() req: { user: AuthedUser },
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AddActividadDto
  ) {
    return this.expedientes.addActividad(id, dto, req.user);
  }
}
