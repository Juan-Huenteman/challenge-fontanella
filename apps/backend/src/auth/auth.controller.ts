import { Body, Controller, Get, Patch, Post, Request, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthedUser } from '../common/auth-user';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { Public } from './public.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';

const COOKIE_NAME = 'access_token';

function cookieOptions(config: ConfigService) {
  const secure = config.get<string>('COOKIE_SECURE') === 'true' || process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure,
  };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService
  ) {}

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión (sesión en cookie httpOnly)' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response
  ) {
    const out = await this.auth.login(dto);
    res.cookie(COOKIE_NAME, out.access_token, {
      ...cookieOptions(this.config),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return { user: out.user };
  }

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Registro (cuenta con rol usuario)' })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response
  ) {
    const out = await this.auth.register(dto);
    res.cookie(COOKIE_NAME, out.access_token, {
      ...cookieOptions(this.config),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return { user: out.user };
  }

  @Public()
  @Post('logout')
  @ApiOperation({ summary: 'Cerrar sesión' })
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    return { ok: true };
  }

  @Get('me')
  @ApiCookieAuth('access_token')
  @ApiBearerAuth('Bearer')
  @ApiOperation({ summary: 'Usuario actual' })
  me(
    @Request()
    req: { user: AuthedUser }
  ) {
    return {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      active: req.user.active,
      lawyerId: req.user.lawyerId,
      preferredTimezone: req.user.preferredTimezone,
    };
  }

  @Patch('profile')
  @ApiCookieAuth('access_token')
  @ApiBearerAuth('Bearer')
  @ApiOperation({ summary: 'Actualizar huso horario y/o contraseña' })
  updateProfile(
    @Request() req: { user: AuthedUser },
    @Body() dto: UpdateProfileDto
  ) {
    return this.auth.updateProfile(req.user.id, dto);
  }
}
