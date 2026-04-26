import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lawyer } from '../lawyers/entities/lawyer.entity';
import { User } from '../users/entities/user.entity';
import { Specialty } from '../specialty/entities/specialty.entity';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';
import { SedesModule } from '../sedes/sedes.module';

@Module({
  imports: [TypeOrmModule.forFeature([User, Lawyer, Specialty]), SedesModule],
  controllers: [AdminUsersController],
  providers: [AdminUsersService],
})
export class AdminModule {}
