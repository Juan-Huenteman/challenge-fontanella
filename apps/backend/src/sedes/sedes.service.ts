import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sede } from './entities/sede.entity';
import { CreateSedeDto, UpdateSedeDto } from './dto/create-sede.dto';
import { validateWorkScheduleJson } from '../common/utils/work-schedule.util';
import { Lawyer } from '../lawyers/entities/lawyer.entity';

@Injectable()
export class SedesService {
  constructor(@InjectRepository(Sede) private readonly repo: Repository<Sede>) {}

  findAll() {
    return this.repo.find({ order: { name: 'ASC' } });
  }

  async findByIdOrFail(id: string) {
    const s = await this.repo.findOne({ where: { id } });
    if (!s) throw new NotFoundException('Sede no encontrada');
    return s;
  }

  create(dto: CreateSedeDto) {
    validateWorkScheduleJson(dto.workSchedule);
    return this.repo.save(
      this.repo.create({
        name: dto.name.trim(),
        address: dto.address.trim(),
        timezone: dto.timezone,
        workSchedule: dto.workSchedule,
      })
    );
  }

  async update(id: string, dto: UpdateSedeDto) {
    const s = await this.findByIdOrFail(id);
    if (dto.name != null) s.name = dto.name.trim();
    if (dto.address != null) s.address = dto.address.trim();
    if (dto.timezone != null) s.timezone = dto.timezone;
    if (dto.workSchedule != null) {
      validateWorkScheduleJson(dto.workSchedule);
      s.workSchedule = dto.workSchedule;
    }
    return this.repo.save(s);
  }

  async remove(id: string) {
    const s = await this.findByIdOrFail(id);
    const n = await this.repo.manager.count(Lawyer, { where: { sedeId: id } });
    if (n > 0) {
      throw new BadRequestException('No se puede eliminar: hay abogados vinculados a esta sede');
    }
    await this.repo.remove(s);
  }
}
