import { describe, expect, it, jest } from '@jest/globals';
import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from '../src/health/health.module';

describe('HealthController', () => {
  it('devuelve ok cuando la base responde', async () => {
    const pool = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    const controller = new HealthController(pool as never);

    const result = await controller.check();

    expect(result.status).toBe('ok');
    expect(result.api).toBe('up');
    expect(result.db).toBe('up');
  });

  it('responde 503 cuando la base falla', async () => {
    const pool = { query: jest.fn().mockRejectedValue(new Error('down')) };
    const controller = new HealthController(pool as never);

    await expect(controller.check()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
