import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthedUser } from '../common/auth-user';
import { isAdmin, isAsociado, isUser } from '../common/roles';
import { User, UserRole } from '../users/entities/user.entity';
import { Expediente } from '../expedientes/entities/expediente.entity';
import { LawyersService } from '../lawyers/lawyers.service';
import { Lawyer } from '../lawyers/entities/lawyer.entity';
import { assertUtcSlotInWorkSchedule } from '../common/utils/work-schedule.util';
import { isEndAfterStartUtc } from '../common/utils/appointment-time.util';
import {
  buildSlotStartLocals,
  filterSlotsAgainstAppointments,
  SLOT_GRID_STEP_MIN,
} from './available-slots.util';
import { toAppointmentResponse } from './appointment-api.mapper';
import { Appointment } from './entities/appointment.entity';
import { AppointmentTypeEntity } from './entities/appointment-type.entity';
import { AppointmentStatusEntity } from './entities/appointment-status.entity';
import { DEFAULT_APPOINTMENT_STATUS } from './entities/appointment-codes';
import { CreateAppointmentDto, UpdateAppointmentDto } from './dto/create-appointment.dto';

function dtoHas<K extends keyof UpdateAppointmentDto>(dto: UpdateAppointmentDto, key: K): boolean {
  return Object.prototype.hasOwnProperty.call(dto, key);
}

@Injectable()
export class AppointmentsService implements OnModuleInit {
  private readonly typeIdByCode = new Map<string, string>();
  private readonly statusIdByCode = new Map<string, string>();

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Expediente) private readonly expedienteRepo: Repository<Expediente>,
    @InjectRepository(AppointmentTypeEntity)
    private readonly appointmentTypeRepo: Repository<AppointmentTypeEntity>,
    @InjectRepository(AppointmentStatusEntity)
    private readonly appointmentStatusRepo: Repository<AppointmentStatusEntity>,
    private readonly lawyersService: LawyersService
  ) {}

  async onModuleInit() {
    await this.refreshLookupCache();
  }

  private async refreshLookupCache() {
    const [types, statuses] = await Promise.all([
      this.appointmentTypeRepo.find({ order: { sortOrder: 'ASC' } }),
      this.appointmentStatusRepo.find({ order: { sortOrder: 'ASC' } }),
    ]);
    this.typeIdByCode.clear();
    this.statusIdByCode.clear();
    for (const t of types) this.typeIdByCode.set(t.code, t.id);
    for (const s of statuses) this.statusIdByCode.set(s.code, s.id);
  }

  private requireTypeId(code: string): string {
    const id = this.typeIdByCode.get(code);
    if (!id) {
      throw new BadRequestException(`Tipo de cita desconocido: ${code}`);
    }
    return id;
  }

  private requireStatusId(code: string): string {
    const id = this.statusIdByCode.get(code);
    if (!id) {
      throw new BadRequestException(`Estado de cita desconocido: ${code}`);
    }
    return id;
  }

  async getLookups() {
    const [types, statuses] = await Promise.all([
      this.appointmentTypeRepo.find({ order: { sortOrder: 'ASC' } }),
      this.appointmentStatusRepo.find({ order: { sortOrder: 'ASC' } }),
    ]);
    return {
      types: types.map((t) => ({ id: t.id, code: t.code, label: t.label, sortOrder: t.sortOrder })),
      statuses: statuses.map((s) => ({
        id: s.id,
        code: s.code,
        label: s.label,
        sortOrder: s.sortOrder,
      })),
    };
  }

  async findAll(
    user: AuthedUser,
    query: {
      lawyerId?: string;
      from?: string;
      to?: string;
      status?: string;
    }
  ) {
    const isUuid = (s: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
    const qb = this.appointmentRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.lawyer', 'lawyer')
      .leftJoinAndSelect('a.expediente', 'expediente')
      .leftJoinAndSelect('a.appointmentType', 't')
      .leftJoinAndSelect('a.appointmentStatus', 's')
      .orderBy('a.startsAtUtc', 'ASC');

    if (isAsociado(user.role)) {
      if (!user.lawyerId) {
        return [];
      }
      qb.andWhere('a.lawyerId = :myLawyer', { myLawyer: user.lawyerId });
    } else if (isUser(user.role)) {
      qb.andWhere('a.bookedByUserId = :uid', { uid: user.id });
    }
    if (isAdmin(user.role) && query.lawyerId) {
      if (!isUuid(query.lawyerId)) {
        throw new BadRequestException('lawyerId inválido');
      }
      qb.andWhere('a.lawyerId = :lawyerId', { lawyerId: query.lawyerId });
    } else if (isUser(user.role) && query.lawyerId) {
      if (isUuid(query.lawyerId)) {
        qb.andWhere('a.lawyerId = :lawyerId', { lawyerId: query.lawyerId });
      }
    } else if (isAsociado(user.role) && query.lawyerId) {
      if (isUuid(query.lawyerId) && query.lawyerId !== user.lawyerId) {
        throw new ForbiddenException();
      }
    }
    if (query.status) {
      this.requireStatusId(query.status);
      qb.andWhere('s.code = :statusCode', { statusCode: query.status });
    }
    if (query.from && query.to) {
      const fromStart = this.parseDateOnlyToUtcStart(query.from);
      const toExclusive = this.parseDateOnlyToUtcExclusiveEnd(query.to);
      qb.andWhere('a.startsAtUtc < :toEx', { toEx: toExclusive });
      qb.andWhere('a.endsAtUtc > :fromSt', { fromSt: fromStart });
    } else if (query.from || query.to) {
      throw new BadRequestException('Indicá from y to juntos (YYYY-MM-DD)');
    }
    const rows = await qb.getMany();
    return rows.map((a) => toAppointmentResponse(a));
  }

  private parseDateOnlyToUtcStart(ymd: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
      throw new BadRequestException('from/to: formato YYYY-MM-DD');
    }
    return new Date(`${ymd}T00:00:00.000Z`);
  }

  private parseDateOnlyToUtcExclusiveEnd(ymd: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
      throw new BadRequestException('from/to: formato YYYY-MM-DD');
    }
    const d = new Date(`${ymd}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d;
  }

  async findOne(id: string, user: AuthedUser) {
    const a = await this.appointmentRepo.findOne({
      where: { id },
      relations: ['lawyer', 'expediente', 'appointmentType', 'appointmentStatus'],
    });
    if (!a) throw new NotFoundException('Cita no encontrada');
    this.assertCanAccess(a, user);
    return toAppointmentResponse(a);
  }

  /**
   * Inicios (pared, `YYYY-MM-DDTHH:mm`) donde cabe un bloque de `durationMinutes` min
   * sin cruce con otras citas del abogado ni con SCHEDULED del cliente (si aplica).
   */
  async getAvailableSlots(
    user: AuthedUser,
    q: { lawyerId: string; date: string; clientUserId?: string; durationMinutes?: string }
  ) {
    const isUuid = (s: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
    if (!isUuid(q.lawyerId)) {
      throw new BadRequestException('lawyerId inválido');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(q.date)) {
      throw new BadRequestException('date: YYYY-MM-DD');
    }
    this.assertAccessToAvailabilityQuery(user, q.lawyerId, q.clientUserId);
    if (q.clientUserId && !isUuid(q.clientUserId)) {
      throw new BadRequestException('clientUserId inválido');
    }
    const durationMin = this.parseDurationMinutesParam(q.durationMinutes);
    const law = await this.lawyersService.findByIdWithSedeForBooking(q.lawyerId);
    const wallTz = law.sede?.timezone?.trim() || law.timezone;
    if (!law.sede?.workSchedule) {
      return {
        lawyerId: q.lawyerId,
        date: q.date,
        wallClockTimezone: wallTz,
        durationMinutes: durationMin,
        slots: [] as string[],
        reason: 'NO_SEDE' as const,
      };
    }
    const schedule = law.sede.workSchedule;
    const stepMin = Math.min(SLOT_GRID_STEP_MIN, durationMin);
    const raw = buildSlotStartLocals(q.date, wallTz, schedule, { durationMin, stepMin });
    if (raw.length === 0) {
      return {
        lawyerId: q.lawyerId,
        date: q.date,
        wallClockTimezone: wallTz,
        durationMinutes: durationMin,
        slots: [] as string[],
        reason: 'NO_WINDOWS' as const,
      };
    }
    const fromStart = this.parseDateOnlyToUtcStart(q.date);
    const toExclusive = this.parseDateOnlyToUtcExclusiveEnd(q.date);
    const scheduledCode = 'SCHEDULED';
    const lawyerDay = await this.appointmentRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.appointmentStatus', 'st')
      .where('a.lawyerId = :lid', { lid: q.lawyerId })
      .andWhere('st.code = :code', { code: scheduledCode })
      .andWhere('a.startsAtUtc < :toEx', { toEx: toExclusive })
      .andWhere('a.endsAtUtc > :fromSt', { fromSt: fromStart })
      .getMany();
    const lawBlocks = lawyerDay.map((a) => ({
      startsAtUtc: a.startsAtUtc,
      endsAtUtc: a.endsAtUtc,
      statusCode: a.appointmentStatus.code,
    }));
    let slots = filterSlotsAgainstAppointments(
      raw,
      wallTz,
      durationMin,
      lawBlocks,
      [scheduledCode]
    );
    let forClient: string | null = null;
    if (isUser(user.role)) {
      forClient = user.id;
    } else if (q.clientUserId) {
      forClient = q.clientUserId;
    }
    if (forClient) {
      const userDay = await this.appointmentRepo
        .createQueryBuilder('a')
        .leftJoinAndSelect('a.appointmentStatus', 'st')
        .where('a.bookedByUserId = :uid', { uid: forClient })
        .andWhere('st.code = :code', { code: scheduledCode })
        .andWhere('a.startsAtUtc < :toEx', { toEx: toExclusive })
        .andWhere('a.endsAtUtc > :fromSt', { fromSt: fromStart })
        .getMany();
      const uBlocks = userDay.map((a) => ({
        startsAtUtc: a.startsAtUtc,
        endsAtUtc: a.endsAtUtc,
        statusCode: a.appointmentStatus.code,
      }));
      slots = filterSlotsAgainstAppointments(slots, wallTz, durationMin, uBlocks, [scheduledCode]);
    }
    return {
      lawyerId: q.lawyerId,
      date: q.date,
      wallClockTimezone: wallTz,
      durationMinutes: durationMin,
      slots,
      reason: slots.length > 0 ? null : 'FULL',
    };
  }

  private parseDurationMinutesParam(raw?: string): number {
    if (raw == null || String(raw).trim() === '') {
      return 30;
    }
    const n = Math.floor(Number(raw));
    if (!Number.isFinite(n) || n < 5 || n > 480) {
      throw new BadRequestException('durationMinutes: entero entre 5 y 480 (default 30)');
    }
    return n;
  }

  private assertAccessToAvailabilityQuery(
    user: AuthedUser,
    lawyerId: string,
    clientUserId?: string
  ) {
    if (isAsociado(user.role)) {
      if (!user.lawyerId || user.lawyerId !== lawyerId) {
        throw new ForbiddenException();
      }
    }
    if (isUser(user.role) && clientUserId != null && clientUserId.length > 0) {
      if (clientUserId !== user.id) {
        throw new ForbiddenException();
      }
    }
  }

  private assertCanAccess(a: Appointment, user: AuthedUser) {
    if (isAdmin(user.role)) return;
    if (isAsociado(user.role)) {
      if (user.lawyerId !== a.lawyerId) {
        throw new ForbiddenException();
      }
      return;
    }
    if (isUser(user.role)) {
      if (a.bookedByUserId !== user.id) {
        throw new ForbiddenException('Solo podés ver citas que coordinaste con tu cuenta');
      }
    }
  }

  private async assertExpedienteFits(
    a: { lawyerId: string; bookedByUserId: string | null; clientEmail: string },
    expedienteId: string
  ) {
    const ex = await this.expedienteRepo.findOne({
      where: { id: expedienteId },
      relations: ['lawyers', 'user'],
    });
    if (!ex) throw new NotFoundException('Expediente no encontrado');
    const lawyerIds = ex.lawyers?.map((l) => l.id) ?? [];
    if (!lawyerIds.includes(a.lawyerId)) {
      throw new BadRequestException('Ese expediente no incluye al abogado de esta cita');
    }
    if (a.bookedByUserId) {
      if (ex.user?.id !== a.bookedByUserId) {
        throw new BadRequestException('El expediente no pertenece al usuario de la cita');
      }
    } else {
      const em = (ex.user?.email ?? '').trim().toLowerCase();
      const ce = (a.clientEmail ?? '').trim().toLowerCase();
      if (!em || em !== ce) {
        throw new BadRequestException('El email de la cita debe coincidir con el titular del expediente');
      }
    }
  }

  async create(dto: CreateAppointmentDto, user: AuthedUser) {
    if (isUser(user.role) && dto.clientUserId) {
      throw new BadRequestException('No podés vincular otra cuenta de cliente en la misma cita');
    }
    if (dto.clientUserId && !isAdmin(user.role) && !isAsociado(user.role)) {
      throw new ForbiddenException();
    }
    if (isAsociado(user.role)) {
      if (!user.lawyerId || user.lawyerId !== dto.lawyerId) {
        throw new ForbiddenException('Solo podés gestionar citas de tu calendario asignado');
      }
    }
    let lawWithSede: Lawyer | null = null;
    if (isUser(user.role) || isAsociado(user.role)) {
      lawWithSede = await this.lawyersService.findByIdWithSedeForBooking(dto.lawyerId);
    } else {
      await this.lawyersService.findByIdOrFail(dto.lawyerId);
    }
    const start = new Date(dto.startsAtUtc);
    const end = new Date(dto.endsAtUtc);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException('Fechas inválidas');
    }
    if (!isEndAfterStartUtc(start, end)) {
      throw new BadRequestException('El fin debe ser posterior al inicio');
    }
    const typeId = this.requireTypeId(dto.type);
    const statusCode = (dto.status && dto.status.trim() !== '' ? dto.status : DEFAULT_APPOINTMENT_STATUS) as string;
    const statusId = this.requireStatusId(statusCode);
    if (statusCode === 'SCHEDULED') {
      await this.assertNoOverlapOrThrow(dto.lawyerId, start, end, null);
    }
    if (lawWithSede && statusCode === 'SCHEDULED' && lawWithSede.sede) {
      assertUtcSlotInWorkSchedule(start, end, lawWithSede.sede.timezone, lawWithSede.sede.workSchedule);
    }
    let clientName = String(dto.clientName ?? '').trim();
    let clientEmail = String(dto.clientEmail ?? '').trim();
    let bookedByUserId: string | null = null;
    if (isUser(user.role)) {
      bookedByUserId = user.id;
    } else if (dto.clientUserId) {
      const target = await this.userRepo.findOne({ where: { id: dto.clientUserId } });
      if (!target) {
        throw new NotFoundException('Usuario cliente no encontrado');
      }
      if (target.role !== UserRole.USUARIO) {
        throw new BadRequestException('Solo se puede vincular a un usuario con rol cliente');
      }
      if (!target.active) {
        throw new BadRequestException('Ese usuario está inactivo');
      }
      clientEmail = target.email;
      clientName = target.email;
      bookedByUserId = target.id;
    } else {
      if (!clientName || !clientEmail) {
        throw new BadRequestException('Nombre (o apellidos) e email de la persona a contactar');
      }
      bookedByUserId = null;
    }
    let expedienteId: string | null = null;
    if (dto.expedienteId) {
      await this.assertExpedienteFits(
        { lawyerId: dto.lawyerId, bookedByUserId, clientEmail },
        dto.expedienteId
      );
      expedienteId = dto.expedienteId;
    }
    const entity = this.appointmentRepo.create({
      lawyerId: dto.lawyerId,
      clientName,
      clientEmail,
      typeId,
      statusId,
      startsAtUtc: start,
      endsAtUtc: end,
      notes: dto.notes ?? null,
      bookedByUserId,
      expedienteId,
    });
    const saved = await this.appointmentRepo.save(entity);
    return this.findOne(saved.id, user);
  }

  async update(id: string, dto: UpdateAppointmentDto, user: AuthedUser) {
    const current = await this.appointmentRepo.findOne({
      where: { id },
      relations: ['appointmentType', 'appointmentStatus', 'expediente'],
    });
    if (!current) throw new NotFoundException('Cita no encontrada');
    this.assertCanAccess(current, user);
    if (isUser(user.role)) {
      if (current.appointmentStatus?.code !== 'SCHEDULED') {
        throw new ForbiddenException('Solo se pueden modificar citas en estado agendada');
      }
    }

    const start =
      dtoHas(dto, 'startsAtUtc') && dto.startsAtUtc != null && String(dto.startsAtUtc).length > 0
        ? new Date(dto.startsAtUtc)
        : current.startsAtUtc;
    const end =
      dtoHas(dto, 'endsAtUtc') && dto.endsAtUtc != null && String(dto.endsAtUtc).length > 0
        ? new Date(dto.endsAtUtc)
        : current.endsAtUtc;
    if (dtoHas(dto, 'startsAtUtc') && Number.isNaN(start.getTime())) {
      throw new BadRequestException('Fecha inicio inválida');
    }
    if (dtoHas(dto, 'endsAtUtc') && Number.isNaN(end.getTime())) {
      throw new BadRequestException('Fecha fin inválida');
    }
    if (!isEndAfterStartUtc(start, end)) {
      throw new BadRequestException('El fin debe ser posterior al inicio');
    }
    const newLawyerId = current.lawyerId;
    if (isAsociado(user.role) && current.lawyerId !== user.lawyerId) {
      throw new ForbiddenException();
    }
    const nextStatusCode = dtoHas(dto, 'status') && dto.status != null && String(dto.status).trim() !== ''
      ? String(dto.status).trim()
      : current.appointmentStatus.code;
    if (nextStatusCode === 'SCHEDULED') {
      await this.assertNoOverlapOrThrow(newLawyerId, start, end, id);
    }
    if (isUser(user.role) && nextStatusCode === 'SCHEDULED') {
      const law = await this.lawyersService.findByIdWithSedeForBooking(newLawyerId);
      if (law.sede) {
        assertUtcSlotInWorkSchedule(start, end, law.sede.timezone, law.sede.workSchedule);
      }
    }
    if (dtoHas(dto, 'clientName')) current.clientName = dto.clientName as string;
    if (dtoHas(dto, 'clientEmail')) current.clientEmail = dto.clientEmail as string;
    if (dtoHas(dto, 'type')) {
      current.typeId = this.requireTypeId(dto.type as string);
    }
    if (dtoHas(dto, 'status')) {
      const sc = (dto.status as string)?.trim() ?? '';
      if (sc.length > 0) {
        current.statusId = this.requireStatusId(sc);
      }
    }
    if (dtoHas(dto, 'startsAtUtc')) current.startsAtUtc = start;
    if (dtoHas(dto, 'endsAtUtc')) current.endsAtUtc = end;
    if (dtoHas(dto, 'notes')) current.notes = dto.notes != null && dto.notes !== '' ? dto.notes : null;
    if (dtoHas(dto, 'expedienteId')) {
      current.expedienteId = dto.expedienteId == null ? null : dto.expedienteId;
    }
    if (current.expedienteId) {
      await this.assertExpedienteFits(
        {
          lawyerId: current.lawyerId,
          bookedByUserId: current.bookedByUserId,
          clientEmail: current.clientEmail,
        },
        current.expedienteId
      );
    }
    await this.appointmentRepo.save(current);
    return this.findOne(id, user);
  }

  async remove(id: string, user: AuthedUser) {
    const a = await this.appointmentRepo.findOne({ where: { id } });
    if (!a) throw new NotFoundException('Cita no encontrada');
    this.assertCanAccess(a, user);
    await this.appointmentRepo.delete({ id });
  }

  async updateStatus(id: string, statusCode: string, user: AuthedUser) {
    const current = await this.appointmentRepo.findOne({
      where: { id },
      relations: ['appointmentStatus'],
    });
    if (!current) throw new NotFoundException('Cita no encontrada');
    this.assertCanAccess(current, user);
    if (isUser(user.role)) {
      if (statusCode !== 'CANCELLED') {
        throw new ForbiddenException('Solo podés cancelar (no reactivar) tus citas');
      }
    }
    if (statusCode === 'SCHEDULED') {
      await this.assertNoOverlapOrThrow(
        current.lawyerId,
        current.startsAtUtc,
        current.endsAtUtc,
        id
      );
    }
    const statusId = this.requireStatusId(statusCode);
    await this.appointmentRepo.update({ id }, { statusId });
    return this.findOne(id, user);
  }

  private async assertNoOverlapOrThrow(
    lawyerId: string,
    newStart: Date,
    newEnd: Date,
    excludeId: string | null
  ) {
    const qb = this.appointmentRepo
      .createQueryBuilder('a')
      .leftJoin('a.appointmentStatus', 'cst')
      .where('a.lawyerId = :lawyerId', { lawyerId })
      .andWhere('cst.code != :cancelled', { cancelled: 'CANCELLED' })
      .andWhere('a.startsAtUtc < :newEnd', { newEnd: newEnd })
      .andWhere('a.endsAtUtc > :newStart', { newStart: newStart });
    if (excludeId != null) {
      qb.andWhere('a.id != :eid', { eid: excludeId });
    }
    const first = await qb.getOne();
    if (first) {
      throw new ConflictException(
        'Se superpone con otra cita activa (no cancelada) del mismo abogado'
      );
    }
  }
}
