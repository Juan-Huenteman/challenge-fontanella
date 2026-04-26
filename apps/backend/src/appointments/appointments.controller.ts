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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthedUser } from '../common/auth-user';
import { AppointmentsService } from './appointments.service';
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
  UpdateAppointmentStatusDto,
} from './dto/create-appointment.dto';

@ApiTags('appointments')
@ApiBearerAuth('Bearer')
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get()
  findAll(
    @Req() req: { user: AuthedUser },
    @Query('lawyerId') lawyerId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('status') status?: string
  ) {
    return this.appointments.findAll(req.user, { lawyerId, from, to, status });
  }

  @Get('lookups')
  getLookups() {
    return this.appointments.getLookups();
  }

  @Get('available-slots')
  getAvailable(
    @Req() req: { user: AuthedUser },
    @Query('lawyerId') lawyerId: string,
    @Query('date') date: string,
    @Query('clientUserId') clientUserId?: string,
    @Query('durationMinutes') durationMinutes?: string
  ) {
    return this.appointments.getAvailableSlots(req.user, {
      lawyerId,
      date,
      clientUserId,
      durationMinutes,
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: AuthedUser }) {
    return this.appointments.findOne(id, req.user);
  }

  @Post()
  create(
    @Body() dto: CreateAppointmentDto,
    @Req() req: { user: AuthedUser }
  ) {
    return this.appointments.create(dto, req.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAppointmentDto,
    @Req() req: { user: AuthedUser }
  ) {
    return this.appointments.update(id, dto, req.user);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user: AuthedUser }
  ) {
    return this.appointments.remove(id, req.user);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAppointmentStatusDto,
    @Req() req: { user: AuthedUser }
  ) {
    return this.appointments.updateStatus(id, dto.status, req.user);
  }
}
