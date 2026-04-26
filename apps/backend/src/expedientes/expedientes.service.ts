import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Appointment } from '../appointments/entities/appointment.entity';
import { AuthedUser } from '../common/auth-user';
import { isAdmin, isAsociado, isUser, ROLES } from '../common/roles';
import { Lawyer } from '../lawyers/entities/lawyer.entity';
import { User } from '../users/entities/user.entity';
import { Expediente } from './entities/expediente.entity';
import { ExpedienteActividad } from './entities/expediente-actividad.entity';
import { AddActividadDto, CreateExpedienteDto } from './dto/expediente.dto';

@Injectable()
export class ExpedientesService {
  constructor(
    @InjectRepository(Expediente) private readonly expedientes: Repository<Expediente>,
    @InjectRepository(ExpedienteActividad) private readonly actividades: Repository<ExpedienteActividad>,
    @InjectRepository(Lawyer) private readonly lawyers: Repository<Lawyer>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>
  ) {}

  private async canAccess(e: Expediente, u: AuthedUser) {
    if (isAdmin(u.role)) return;
    if (isUser(u.role)) {
      if (e.user?.id === u.id) return;
    }
    if (isAsociado(u.role)) {
      if (u.lawyerId) {
        const has = e.lawyers?.some((l) => l.id === u.lawyerId) ?? false;
        if (has) return;
      }
    }
    throw new ForbiddenException();
  }

  private async findOneLoaded(id: string) {
    const e = await this.expedientes.findOne({
      where: { id },
      relations: ['user', 'lawyers', 'actividades', 'actividades.authorLawyer'],
    });
    if (!e) throw new NotFoundException('Expediente no encontrado');
    return e;
  }

  listClienteUserOptions() {
    return this.users.find({
      where: { role: ROLES.USUARIO },
      order: { email: 'ASC' },
      select: { id: true, email: true },
    });
  }

  async listForUser(u: AuthedUser) {
    if (isAdmin(u.role)) {
      return this.expedientes.find({
        order: { updatedAt: 'DESC' },
        relations: ['user', 'lawyers'],
      });
    }
    if (isUser(u.role)) {
      return this.expedientes.find({
        where: { user: { id: u.id } },
        order: { updatedAt: 'DESC' },
        relations: ['user', 'lawyers'],
      });
    }
    if (isAsociado(u.role)) {
      if (u.lawyerId == null) return [];
      return this.expedientes
        .createQueryBuilder('e')
        .leftJoinAndSelect('e.user', 'us')
        .leftJoinAndSelect('e.lawyers', 'lw')
        .where('lw.id = :lid', { lid: u.lawyerId })
        .orderBy('e.updatedAt', 'DESC')
        .getMany();
    }
    return [];
  }

  async create(dto: CreateExpedienteDto, actor: AuthedUser) {
    const client = await this.users.findOne({ where: { id: dto.userId } });
    if (!client) throw new NotFoundException('Usuario no encontrado');
    if (!isUser(client.role)) {
      throw new BadRequestException('El expediente se asocia a un usuario con rol USUARIO');
    }
    const lrows = await this.lawyers.findBy({ id: In(dto.lawyerIds) });
    if (lrows.length !== dto.lawyerIds.length) {
      throw new BadRequestException('Abogado inexistente en la asignación');
    }
    if (isAsociado(actor.role)) {
      if (actor.lawyerId == null) throw new ForbiddenException();
      if (!dto.lawyerIds.includes(actor.lawyerId)) {
        throw new BadRequestException('Debés incluirte en los abogados asignados');
      }
    } else if (!isAdmin(actor.role)) {
      throw new ForbiddenException();
    }
    const e = this.expedientes.create({
      user: client,
      title: dto.title,
      description: dto.description ?? null,
      lawyers: lrows,
    });
    return this.expedientes.save(e);
  }

  async getOne(id: string, u: AuthedUser) {
    const e = await this.findOneLoaded(id);
    await this.canAccess(e, u);
    const out: Record<string, unknown> = {
      id: e.id,
      userId: e.user?.id,
      title: e.title,
      description: e.description,
      createdAt: e.createdAt,
      updatedAt: e.updatedAt,
      user: e.user
        ? { id: e.user.id, email: e.user.email, role: e.user.role }
        : null,
      lawyers: (e.lawyers ?? []).map((l) => ({
        id: l.id,
        firstName: l.firstName,
        lastName: l.lastName,
        email: l.email,
      })),
      actividades: (e.actividades ?? [])
        .slice()
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map((a) => ({
          id: a.id,
          body: a.body,
          createdAt: a.createdAt,
          authorLawyerId: a.authorLawyer?.id,
          author: a.authorLawyer
            ? {
                firstName: a.authorLawyer.firstName,
                lastName: a.authorLawyer.lastName,
              }
            : null,
        })),
    };
    if (isAsociado(u.role) && u.lawyerId) {
      const has = (e.lawyers ?? []).some((l) => l.id === u.lawyerId);
      if (has && e.user) {
        const appts = await this.citasWithClient(u.lawyerId, e.user.id, e.user.email);
        (out as { citasConCliente?: typeof appts })['citasConCliente'] = appts;
      }
    }
    return out;
  }

  /**
   * Última cita (ya pasó) y próxima cita (agendada, futuro) del abogado con el usuario cliente.
   */
  private async citasWithClient(
    lawyerId: string,
    clientUserId: string,
    clientEmail: string | null
  ) {
    const now = new Date();
    const contact = {
      uid: clientUserId,
      em: clientEmail != null && clientEmail !== '' ? clientEmail : '___no_email___',
    };

    const last = await this.appointments
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.appointmentType', 'tyL')
      .leftJoinAndSelect('a.appointmentStatus', 'stL')
      .where('a.lawyerId = :lawyerId', { lawyerId })
      .andWhere('stL.code != :c', { c: 'CANCELLED' })
      .andWhere('(a.bookedByUserId = :uid OR LOWER(a.clientEmail) = LOWER(:em))', contact)
      .andWhere('a.startsAtUtc < :now', { now })
      .orderBy('a.startsAtUtc', 'DESC')
      .limit(1)
      .getOne();

    const next = await this.appointments
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.appointmentType', 'tyN')
      .leftJoinAndSelect('a.appointmentStatus', 'stN')
      .where('a.lawyerId = :lawyerId', { lawyerId })
      .andWhere('stN.code = :s', { s: 'SCHEDULED' })
      .andWhere('a.startsAtUtc >= :now', { now })
      .andWhere('(a.bookedByUserId = :uid OR LOWER(a.clientEmail) = LOWER(:em))', contact)
      .orderBy('a.startsAtUtc', 'ASC')
      .limit(1)
      .getOne();

    const pick = (a: Appointment | null) =>
      a
        ? {
            id: a.id,
            startsAtUtc: a.startsAtUtc,
            endsAtUtc: a.endsAtUtc,
            status: a.appointmentStatus?.code,
            type: a.appointmentType?.code,
          }
        : null;
    return { ultima: pick(last), proxima: pick(next) };
  }

  async addActividad(
    expedienteId: string,
    dto: AddActividadDto,
    u: AuthedUser
  ): Promise<ExpedienteActividad> {
    if (isUser(u.role)) {
      throw new ForbiddenException();
    }
    const e = await this.findOneLoaded(expedienteId);
    await this.canAccess(e, u);
    if (isAsociado(u.role)) {
      if (u.lawyerId == null) throw new ForbiddenException();
      const inTeam = (e.lawyers ?? []).some((l) => l.id === u.lawyerId);
      if (!inTeam) throw new ForbiddenException();
      const a = this.actividades.create({
        expediente: e,
        body: dto.body.trim(),
        authorLawyer: { id: u.lawyerId } as Lawyer,
      });
      await this.expedientes.update({ id: e.id }, { updatedAt: new Date() });
      return this.actividades.save(a);
    }
    if (isAdmin(u.role)) {
      const anyLawyer = (e.lawyers ?? [])[0];
      if (!anyLawyer) throw new BadRequestException('El expediente no tiene abogados asignados');
      const a = this.actividades.create({
        expediente: e,
        body: dto.body.trim(),
        authorLawyer: { id: anyLawyer.id } as Lawyer,
      });
      await this.expedientes.update({ id: e.id }, { updatedAt: new Date() });
      return this.actividades.save(a);
    }
    throw new ForbiddenException();
  }
}
