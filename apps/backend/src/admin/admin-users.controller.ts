import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ROLES } from '../common/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminUsersService } from './admin-users.service';
import { CreateAdminUserDto, UpdateAdminUserDto } from './dto/admin-user.dto';

@ApiTags('admin')
@ApiBearerAuth('Bearer')
@Controller('admin')
@UseGuards(RolesGuard)
@Roles(ROLES.ADMIN)
export class AdminUsersController {
  constructor(private readonly admin: AdminUsersService) {}

  @Get('users')
  @ApiOperation({ summary: 'Listar cuentas' })
  listUsers() {
    return this.admin.list();
  }

  @Post('users')
  @ApiOperation({ summary: 'Crear o asignar usuario' })
  createUser(@Body() dto: CreateAdminUserDto) {
    return this.admin.create(dto);
  }

  @Patch('users/:id')
  @ApiOperation({ summary: 'Actualizar rol, estado o vínculo con abogado' })
  updateUser(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAdminUserDto) {
    return this.admin.update(id, dto);
  }
}
