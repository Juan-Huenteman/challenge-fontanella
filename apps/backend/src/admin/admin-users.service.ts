import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { In, Repository } from 'typeorm';
import { isAsociado, ROLES } from '../common/roles';
import { User } from '../users/entities/user.entity';
import { CreateAdminUserDto, UpdateAdminUserDto } from './dto/admin-user.dto';
import { Lawyer } from '../lawyers/entities/lawyer.entity';
import { Specialty } from '../specialty/entities/specialty.entity';
import { SedesService } from '../sedes/sedes.service';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Lawyer) private readonly lawyers: Repository<Lawyer>,
    @InjectRepository(Specialty) private readonly specialties: Repository<Specialty>,
    private readonly sedes: SedesService
  ) {}

  async list() {
    const list = await this.users.find({ order: { id: 'ASC' } });
    const withLawyer = await this.lawyers.find({ select: { id: true, userId: true } });
    const byUser = new Map(withLawyer.map((l) => [l.userId, l.id]));
    return list.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      active: u.active,
      preferredTimezone: u.preferredTimezone,
      lawyerId: byUser.get(u.id) ?? null,
      createdAt: u.createdAt,
    }));
  }

  private async requireSpecialties(ids: string[] | null) {
    if (ids == null || !ids.length) return [] as Specialty[];
    const list = await this.specialties.findBy({ id: In(ids) });
    if (list.length !== ids.length) {
      throw new BadRequestException('Especialidad inexistente');
    }
    return list;
  }

  async create(dto: CreateAdminUserDto) {
    const email = dto.email.toLowerCase().trim();
    if (await this.users.count({ where: { email } })) {
      throw new ConflictException('Email ya registrado');
    }
    if (isAsociado(dto.role)) {
      if (!dto.lawyer) {
        throw new BadRequestException('Un asociado requiere el perfil de abogado (lawyer)');
      }
      const sp = await this.requireSpecialties(dto.lawyer.specialtyIds ?? null);
      const passwordHash = await bcrypt.hash(dto.password, 10);
      let sedeId: string | null = null;
      let tz = dto.lawyer.timezone;
      if (dto.lawyer.sedeId) {
        const sede = await this.sedes.findByIdOrFail(dto.lawyer.sedeId);
        sedeId = sede.id;
        tz = sede.timezone;
      }
      const addr = dto.lawyer.address != null && dto.lawyer.address.trim() !== '' ? dto.lawyer.address.trim() : null;
      const u = await this.users.save(
        this.users.create({
          email,
          passwordHash,
          role: ROLES.ASOCIADO,
          active: typeof dto.active === 'boolean' ? dto.active : true,
        })
      );
      try {
        await this.lawyers.save(
          this.lawyers.create({
            firstName: dto.lawyer.firstName,
            lastName: dto.lawyer.lastName,
            email: dto.lawyer.email,
            country: dto.lawyer.country,
            city: dto.lawyer.city,
            timezone: tz,
            address: addr,
            sedeId,
            userId: u.id,
            specialties: sp,
          })
        );
      } catch (e: unknown) {
        await this.users.delete({ id: u.id });
        if (e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === '23505') {
          throw new ConflictException('El email del perfil de abogado ya existe');
        }
        throw e;
      }
      const lid = (await this.lawyers.findOne({ where: { userId: u.id } }))?.id ?? null;
      return { id: u.id, email: u.email, role: u.role, active: u.active, lawyerId: lid, createdAt: u.createdAt };
    }
    if (dto.lawyer) {
      throw new BadRequestException('Solo hace falta perfil (lawyer) para rol ASOCIADO');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const u = await this.users.save(
      this.users.create({
        email,
        passwordHash,
        role: dto.role,
        active: typeof dto.active === 'boolean' ? dto.active : true,
      })
    );
    return {
      id: u.id,
      email: u.email,
      role: u.role,
      active: u.active,
      lawyerId: null,
      createdAt: u.createdAt,
    };
  }

  private async getLawyerIdByUserId(userId: string): Promise<string | null> {
    const l = await this.lawyers.findOne({ where: { userId }, select: { id: true } });
    return l?.id ?? null;
  }

  async update(id: string, dto: UpdateAdminUserDto) {
    const u = await this.users.findOne({ where: { id } });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    const prevRole = u.role;
    if (!!dto.email) u.email = dto.email.toLowerCase().trim();
    if (!!dto.password) u.passwordHash = await bcrypt.hash(dto.password, 10);
    if (typeof dto.active === 'boolean') u.active = dto.active;
    if (!!dto.role) {
      const next = dto.role;
      if (next !== prevRole) {
        if (isAsociado(prevRole) && !isAsociado(next)) {
          await this.lawyers.delete({ userId: u.id });
        }
        if (isAsociado(next) && !isAsociado(prevRole)) {
          if (!dto.lawyer) {
            throw new BadRequestException('Incluí el perfil (lawyer) al pasar a ASOCIADO');
          }
          const has = await this.lawyers.findOne({ where: { userId: u.id } });
          if (has) {
            throw new BadRequestException('El usuario ya tiene un perfil de abogado');
          }
          const sp = await this.requireSpecialties(dto.lawyer.specialtyIds ?? null);
          let sedeId: string | null = null;
          let tz = dto.lawyer.timezone;
          if (dto.lawyer.sedeId) {
            const sede = await this.sedes.findByIdOrFail(dto.lawyer.sedeId);
            sedeId = sede.id;
            tz = sede.timezone;
          }
          const addr = dto.lawyer.address != null && dto.lawyer.address.trim() !== '' ? dto.lawyer.address.trim() : null;
          try {
            await this.lawyers.save(
              this.lawyers.create({
                firstName: dto.lawyer.firstName,
                lastName: dto.lawyer.lastName,
                email: dto.lawyer.email,
                country: dto.lawyer.country,
                city: dto.lawyer.city,
                timezone: tz,
                address: addr,
                sedeId,
                userId: u.id,
                specialties: sp,
              })
            );
          } catch (e: unknown) {
            if (e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === '23505') {
              throw new ConflictException('El email del perfil de abogado ya existe');
            }
            throw e;
          }
        }
      }
      u.role = next;
    }
    if (isAsociado(u.role)) {
      const lid = await this.getLawyerIdByUserId(u.id);
      if (lid == null) {
        throw new BadRequestException('Un asociado debe tener perfil de abogado vinculado');
      }
    }
    try {
      const s = await this.users.save(u);
      const lawyerId = await this.getLawyerIdByUserId(s.id);
      return {
        id: s.id,
        email: s.email,
        role: s.role,
        active: s.active,
        lawyerId,
        createdAt: s.createdAt,
      };
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === '23505') {
        throw new ConflictException('Email duplicado');
      }
      throw e;
    }
  }
}
