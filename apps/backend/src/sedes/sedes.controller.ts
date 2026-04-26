import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ROLES } from '../common/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SedesService } from './sedes.service';
import { CreateSedeDto, UpdateSedeDto } from './dto/create-sede.dto';

@ApiTags('sedes')
@ApiBearerAuth('Bearer')
@Controller('sedes')
export class SedesController {
  constructor(private readonly sedes: SedesService) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Listar sedes' })
  findAll() {
    return this.sedes.findAll();
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Obtener sede' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.sedes.findByIdOrFail(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Crear sede' })
  create(@Body() dto: CreateSedeDto) {
    return this.sedes.create(dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Actualizar sede' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateSedeDto) {
    return this.sedes.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(ROLES.ADMIN)
  @HttpCode(204)
  @ApiOperation({ summary: 'Eliminar sede (si no hay abogados vinculados)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.sedes.remove(id);
  }
}
