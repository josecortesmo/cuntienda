import { Controller, Get, Inject, Module, ServiceUnavailableException } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.module';

type HealthPayload = {
  status: 'ok' | 'degraded';
  api: 'up';
  db: 'up' | 'down';
  timestamp: string;
};

@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  @Get()
  async check(): Promise<HealthPayload> {
    const timestamp = new Date().toISOString();
    try {
      await this.pool.query('SELECT 1');
      return { status: 'ok', api: 'up', db: 'up', timestamp };
    } catch {
      const payload: HealthPayload = { status: 'degraded', api: 'up', db: 'down', timestamp };
      throw new ServiceUnavailableException(payload);
    }
  }
}

@Module({
  controllers: [HealthController],
})
export class HealthModule {}
