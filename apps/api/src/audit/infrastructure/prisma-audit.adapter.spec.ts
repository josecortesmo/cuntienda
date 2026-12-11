import { beforeEach, describe, expect, it } from '@jest/globals';
import { PrismaAuditAdapter } from './prisma-audit.adapter';
import { asPrisma, createPrisma, type PrismaMock } from '../../../test/helpers/fixtures';

describe('PrismaAuditAdapter', () => {
  let prisma: PrismaMock;
  let adapter: PrismaAuditAdapter;

  beforeEach(() => {
    prisma = createPrisma();
    adapter = new PrismaAuditAdapter(asPrisma(prisma));
  });

  it('registra el evento en audit_logs', async () => {
    await adapter.log('user-1', 'LOGIN', 'USER', 'user-1', { ip: 'local' });
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it('registra sin entidad ni detalle', async () => {
    await adapter.log('user-1', 'LOGIN', 'USER');
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ entityId: null }) }),
    );
  });

  it('no propaga el error si la auditoria falla', async () => {
    prisma.auditLog.create.mockRejectedValueOnce(new Error('db down'));
    await expect(adapter.log('user-1', 'LOGIN', 'USER')).resolves.toBeUndefined();
  });
});
