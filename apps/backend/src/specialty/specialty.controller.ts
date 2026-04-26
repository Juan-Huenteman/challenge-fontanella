import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Public } from '../auth/public.decorator';
import { Specialty } from './entities/specialty.entity';

@ApiTags('specialties')
@ApiBearerAuth('Bearer')
@Controller('specialties')
export class SpecialtyController {
  constructor(
    @InjectRepository(Specialty) private readonly repo: Repository<Specialty>
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Listar áreas de práctica' })
  list() {
    return this.repo.find({ order: { name: 'ASC' } });
  }
}
