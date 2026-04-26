import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from './entities/appointment.entity';
import { AppointmentTypeEntity } from './entities/appointment-type.entity';
import { AppointmentStatusEntity } from './entities/appointment-status.entity';
import { AppointmentsService } from './appointments.service';
import { AppointmentsController } from './appointments.controller';
import { Expediente } from '../expedientes/entities/expediente.entity';
import { LawyersModule } from '../lawyers/lawyers.module';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Appointment, User, Expediente, AppointmentTypeEntity, AppointmentStatusEntity]),
    LawyersModule,
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
})
export class AppointmentsModule {}
