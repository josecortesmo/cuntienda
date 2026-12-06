import {
  Controller,
  Get,
  Module,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Public } from '../common/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async check(): Promise<{ status: string; api: string; db: string; timestamp: string }> {
    const timestamp = new Date().toISOString();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', api: 'up', db: 'up', timestamp };
    } catch {
      throw new ServiceUnavailableException({
        status: 'degraded',
        api: 'up',
        db: 'down',
        timestamp,
      });
    }
  }
}

@Module({
  controllers: [HealthController],
})
export class HealthModule {}