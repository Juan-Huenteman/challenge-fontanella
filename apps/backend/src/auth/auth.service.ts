import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Lawyer } from '../lawyers/entities/lawyer.entity';
import { isAsociado, ROLES } from '../common/roles';
import { User, UserRole } from '../users/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Lawyer)
    private readonly lawyers: Repository<Lawyer>,
    private readonly jwt: JwtService
  ) {}

  private async resolveLawyerId(userId: string, role: UserRole): Promise<string | null> {
    if (!isAsociado(role)) return null;
    const l = await this.lawyers.findOne({ where: { userId }, select: { id: true } });
    return l?.id ?? null;
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    if (await this.users.count({ where: { email } })) {
      throw new ConflictException('Ese email ya está registrado');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.save(
      this.users.create({
        email,
        passwordHash,
        role: ROLES.USUARIO,
        active: true,
        preferredTimezone: dto.preferredTimezone ?? 'America/Argentina/Buenos_Aires',
      })
    );
    return this.buildAuthResponse(user);
  }

  async validateUserByCredentials(rawEmail: string, plain: string) {
    const email = rawEmail.toLowerCase().trim();
    const user = await this.users.findOne({
      where: { email },
      select: {
        id: true,
        email: true,
        role: true,
        active: true,
        passwordHash: true,
        preferredTimezone: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }
    if (!user.active) {
      throw new UnauthorizedException('Cuenta desactivada. Contactá a un administrador.');
    }
    const ok = await bcrypt.compare(plain, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }
    return user;
  }

  async login(dto: LoginDto) {
    const user = await this.validateUserByCredentials(dto.email, dto.password);
    return this.buildAuthResponse(user);
  }

  private async buildAuthResponse(user: User) {
    const lawyerId = await this.resolveLawyerId(user.id, user.role);
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      lawyerId,
    };
    return {
      access_token: this.jwt.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        lawyerId,
        active: user.active,
        preferredTimezone: user.preferredTimezone,
      },
    };
  }

  async getMePayload(userId: string) {
    const u = await this.users.findOne({
      where: { id: userId },
      select: { id: true, email: true, role: true, active: true, preferredTimezone: true },
    });
    if (!u) {
      throw new NotFoundException();
    }
    const lawyerId = await this.resolveLawyerId(u.id, u.role);
    return {
      id: u.id,
      email: u.email,
      role: u.role,
      active: u.active,
      lawyerId,
      preferredTimezone: u.preferredTimezone,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const hasPass = dto.newPassword != null && String(dto.newPassword).length > 0;
    if (hasPass) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Indicá la contraseña actual para cambiarla');
      }
      const row = await this.users.findOne({
        where: { id: userId },
        select: { id: true, passwordHash: true },
      });
      if (!row) {
        throw new NotFoundException();
      }
      const ok = await bcrypt.compare(dto.currentPassword, row.passwordHash);
      if (!ok) {
        throw new BadRequestException('La contraseña actual no es correcta');
      }
      await this.users.update(
        { id: userId },
        { passwordHash: await bcrypt.hash(dto.newPassword as string, 10) }
      );
    }
    if (dto.preferredTimezone != null) {
      await this.users.update({ id: userId }, { preferredTimezone: dto.preferredTimezone });
    }
    return this.getMePayload(userId);
  }
}
