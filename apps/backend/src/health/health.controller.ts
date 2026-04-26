import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';

@ApiExcludeController()
@Controller()
export class HealthController {
  @Public()
  @Get('health')
  health() {
    return { status: 'ok' as const };
  }
}
