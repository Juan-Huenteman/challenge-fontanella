import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { In, Repository } from 'typeorm';
import { AuthedUser } from '../common/auth-user';
import { isAsociado, ROLES } from '../common/roles';
import { User } from '../users/entities/user.entity';
import { Specialty } from '../specialty/entities/specialty.entity';
import { Lawyer } from './entities/lawyer.entity';
import { CreateLawyerDto, UpdateLawyerDto } from './dto/create-lawyer.dto';
import { CreateLawyerWithUserDto } from './dto/create-lawyer-with-user.dto';
import { SedesService } from '../sedes/sedes.service';

@Injectable()
export class LawyersService {
  constructor(
    @InjectRepository(Lawyer) private readonly lawyerRepo: Repository<Lawyer>,
    @InjectRepository(Specialty) private readonly specialtyRepo: Repository<Specialty>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly sedes: SedesService
  ) {}

  async findAll(
    user: AuthedUser,
    query: { q?: string; specialtyIds?: string }
  ): Promise<Lawyer[]> {
    if (isAsociado(user.role)) {
      if (user.lawyerId == null) return [];
      return this.lawyerRepo.find({
        where: { id: user.lawyerId },
        relations: ['specialties', 'sede'],
        order: { id: 'ASC' },
      });
    }
    const qb = this.lawyerRepo
      .createQueryBuilder('l')
      .leftJoinAndSelect('l.specialties', 'sp')
      .leftJoinAndSelect('l.sede', 'sede')
      .orderBy('l.id', 'ASC');
    if (query?.q) {
      const t = `%${query.q.trim()}%`;
      qb.andWhere(
        '(l.firstName ILIKE :t OR l.lastName ILIKE :t OR l.email ILIKE :t OR CONCAT(l.firstName, \' \', l.lastName) ILIKE :t)',
        { t }
      );
    }
    if (query?.specialtyIds) {
      const ids = query.specialtyIds
        .split(',')
        .map((s) => s.trim())
        .filter((s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s));
      if (ids.length) {
        qb.andWhere(
          `EXISTS (SELECT 1 FROM lawyer_specialties ls WHERE ls."lawyerId" = l.id AND ls."specialtyId" IN (:...sids))`,
          { sids: ids }
        );
      }
    }
    return qb.getMany();
  }

  findByIdOrFail(id: string) {
    return this.lawyerRepo
      .findOne({ where: { id }, relations: ['specialties', 'sede'] })
      .then((l) => {
        if (!l) throw new NotFoundException('Abogado no encontrado');
        return l;
      });
  }

  /** Carga sede (horario) para validar reservas de clientes. */
  findByIdWithSedeForBooking(id: string) {
    return this.lawyerRepo
      .findOne({ where: { id }, relations: ['sede'] })
      .then((l) => {
        if (!l) throw new NotFoundException('Abogado no encontrado');
        return l;
      });
  }

  async findOneForUser(id: string, user: AuthedUser) {
    if (isAsociado(user.role)) {
      if (user.lawyerId !== id) {
        throw new ForbiddenException('Solo podés ver el perfil vinculado a tu cuenta');
      }
    }
    return this.findByIdOrFail(id);
  }

  async create(dto: CreateLawyerDto) {
    const u = await this.userRepo.findOne({ where: { id: dto.userId } });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    if (!isAsociado(u.role)) {
      throw new BadRequestException('Solo se puede vincular un perfil a un usuario con rol asociado');
    }
    const taken = await this.lawyerRepo.findOne({ where: { userId: dto.userId } });
    if (taken) {
      throw new BadRequestException('Ese usuario ya tiene un perfil de abogado vinculado');
    }
    let specialties: Specialty[] = [];
    if (dto.specialtyIds?.length) {
      specialties = await this.specialtyRepo.findBy({ id: In(dto.specialtyIds) });
      if (specialties.length !== dto.specialtyIds.length) {
        throw new BadRequestException('Especialidad inexistente');
      }
    }
    let sedeId: string | null = dto.sedeId ?? null;
    let tz = dto.timezone;
    if (dto.sedeId) {
      const sede = await this.sedes.findByIdOrFail(dto.sedeId);
      tz = sede.timezone;
    }
    const address = dto.address != null && dto.address.trim() !== '' ? dto.address.trim() : null;
    try {
      const entity = this.lawyerRepo.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        country: dto.country,
        city: dto.city,
        timezone: tz,
        address,
        sedeId,
        userId: dto.userId,
        specialties,
      });
      return this.lawyerRepo.save(entity);
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === '23505') {
        throw new ConflictException('El email del abogado ya existe');
      }
      throw e;
    }
  }

  async createWithUser(dto: CreateLawyerWithUserDto) {
    const email = dto.email.toLowerCase().trim();
    if (await this.userRepo.findOne({ where: { email } })) {
      throw new ConflictException('El email de acceso ya está registrado');
    }
    const sede = await this.sedes.findByIdOrFail(dto.sedeId);
    let specialties: Specialty[] = [];
    if (dto.specialtyIds?.length) {
      specialties = await this.specialtyRepo.findBy({ id: In(dto.specialtyIds) });
      if (specialties.length !== dto.specialtyIds.length) {
        throw new BadRequestException('Especialidad inexistente');
      }
    }
    const u = await this.userRepo.save(
      this.userRepo.create({
        email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        role: ROLES.ASOCIADO,
        active: true,
      })
    );
    const address = dto.address != null && dto.address.trim() !== '' ? dto.address.trim() : null;
    try {
      return await this.lawyerRepo.save(
        this.lawyerRepo.create({
          firstName: dto.firstName,
          lastName: dto.lastName,
          email,
          country: dto.country,
          city: dto.city,
          timezone: sede.timezone,
          address,
          sedeId: sede.id,
          userId: u.id,
          specialties,
        })
      );
    } catch (e: unknown) {
      await this.userRepo.delete({ id: u.id });
      if (e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === '23505') {
        throw new ConflictException('El email del perfil de abogado ya existe');
      }
      throw e;
    }
  }

  async update(id: string, dto: UpdateLawyerDto) {
    const current = await this.lawyerRepo.findOne({
      where: { id },
      relations: ['specialties'],
    });
    if (!current) throw new NotFoundException('Abogado no encontrado');
    if (!!dto.firstName) current.firstName = dto.firstName;
    if (!!dto.lastName) current.lastName = dto.lastName;
    if (!!dto.email) current.email = dto.email;
    if (!!dto.country) current.country = dto.country;
    if (!!dto.city) current.city = dto.city;
    if (!!dto.timezone) current.timezone = dto.timezone;
    if (dto.address !== undefined) {
      current.address = dto.address != null && dto.address.trim() !== '' ? dto.address.trim() : null;
    }
    if (Object.prototype.hasOwnProperty.call(dto, 'sedeId')) {
      if (dto.sedeId == null || dto.sedeId === '') {
        current.sedeId = null;
      } else {
        const sede = await this.sedes.findByIdOrFail(dto.sedeId);
        current.sedeId = sede.id;
        current.timezone = sede.timezone;
      }
    }
    if (Array.isArray(dto.specialtyIds)) {
      if (dto.specialtyIds.length === 0) {
        current.specialties = [];
      } else {
        const specs = await this.specialtyRepo.findBy({ id: In(dto.specialtyIds) });
        if (specs.length !== dto.specialtyIds.length) {
          throw new BadRequestException('Especialidad inexistente');
        }
        current.specialties = specs;
      }
    }
    try {
      return this.lawyerRepo.save(current);
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === '23505') {
        throw new ConflictException('El email del abogado ya existe');
      }
      throw e;
    }
  }

  async remove(id: string) {
    const law = await this.lawyerRepo.findOne({ where: { id } });
    if (!law) throw new NotFoundException('Abogado no encontrado');
    await this.userRepo.delete(law.userId);
  }
}
