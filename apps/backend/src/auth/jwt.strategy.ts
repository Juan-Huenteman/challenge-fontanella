import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { Lawyer } from '../lawyers/entities/lawyer.entity';
import { isAsociado } from '../common/roles';
import { User, UserRole } from '../users/entities/user.entity';

export type JwtPayload = {
  sub: string;
  email: string;
  role: UserRole;
  lawyerId: string | null;
  iat?: number;
  exp?: number;
};

function extractJwtFromCookieOrHeader(req: Request): string | null {
  const header = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
  if (header) return header;
  const c = req?.cookies as Record<string, string> | undefined;
  return c?.access_token ?? null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Lawyer)
    private readonly lawyers: Repository<Lawyer>
  ) {
    super({
      jwtFromRequest: extractJwtFromCookieOrHeader,
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.users.findOne({
      where: { id: String(payload.sub) },
      select: { id: true, email: true, role: true, active: true, preferredTimezone: true },
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    if (!user.active) {
      throw new UnauthorizedException('Cuenta desactivada');
    }
    let lawyerId: string | null = null;
    if (isAsociado(user.role)) {
      const l = await this.lawyers.findOne({
        where: { userId: user.id },
        select: { id: true },
      });
      lawyerId = l?.id ?? null;
    }
    return { ...user, lawyerId };
  }
}
