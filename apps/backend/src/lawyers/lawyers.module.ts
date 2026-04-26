import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Specialty } from '../specialty/entities/specialty.entity';
import { User } from '../users/entities/user.entity';
import { Lawyer } from './entities/lawyer.entity';
import { LawyersService } from './lawyers.service';
import { LawyersController } from './lawyers.controller';
import { SedesModule } from '../sedes/sedes.module';

@Module({
  imports: [TypeOrmModule.forFeature([Lawyer, Specialty, User]), SedesModule],
  controllers: [LawyersController],
  providers: [LawyersService],
  exports: [LawyersService],
})
export class LawyersModule {}
