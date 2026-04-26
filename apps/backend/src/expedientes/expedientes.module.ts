import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from '../appointments/entities/appointment.entity';
import { Lawyer } from '../lawyers/entities/lawyer.entity';
import { User } from '../users/entities/user.entity';
import { Expediente } from './entities/expediente.entity';
import { ExpedienteActividad } from './entities/expediente-actividad.entity';
import { ExpedientesController } from './expedientes.controller';
import { ExpedientesService } from './expedientes.service';

@Module({
  imports: [TypeOrmModule.forFeature([Expediente, ExpedienteActividad, Lawyer, User, Appointment])],
  controllers: [ExpedientesController],
  providers: [ExpedientesService],
})
export class ExpedientesModule {}
