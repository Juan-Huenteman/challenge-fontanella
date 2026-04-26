import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sede } from './entities/sede.entity';
import { SedesService } from './sedes.service';
import { SedesController } from './sedes.controller';
import { Lawyer } from '../lawyers/entities/lawyer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Sede, Lawyer])],
  controllers: [SedesController],
  providers: [SedesService],
  exports: [SedesService, TypeOrmModule],
})
export class SedesModule {}
