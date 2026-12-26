import { beforeEach, describe, expect, it } from '@jest/globals';
import { Prisma } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../common/domain/errors';
import { asPrisma, createPrisma, type PrismaMock } from '../../../test/helpers/fixtures';
import { PrismaRefundRepository } from './prisma-refund.repository';

const itemRow = {
  id: '66666666-6666-4666-8666-666666666666',
  productId: '22222222-2222-4222-8222-222222222222',
  productSku: 'CAF-001',
  productName: 'Cafe 500 g',
  quantity: 1,
  unitCost: new Prisma.Decimal('1000.00'),
  unitPrice: new Prisma.Decimal('1500.00'),
  subtotal: new Prisma.Decimal('1500.00'),
};

const saleRow = {
  id: '33333333-3333-4333-8333-333333333333',
  userId: '11111111-1111-4111-8111-111111111111',
  total: new Prisma.Decimal('1500.00'),
  paymentMethod: 'CASH',
  note: 'mostrador',
  createdAt: new Date('2026-12-10T00:00:00.000Z'),
  updatedById: null,
  items: [itemRow],
};

const refundRow = {
  id: '55555555-5555-4555-8555-555555555555',
  number: 1,
  saleId: saleRow.id,
  userId: saleRow.userId,
  voidedById: saleRow.userId,
  total: new Prisma.Decimal('1500.00'),
  paymentMethod: 'CASH',
  note: 'mostrador',
  reason: 'Cliente devuelve',
  saleCreatedAt: saleRow.createdAt,
  createdAt: new Date('2026-12-15T14:30:00.000Z'),
  user: { fullName: 'Administrador' },
  voidedBy: { fullName: 'Administrador' },
  items: [itemRow],
};

describe('PrismaRefundRepository', () => {
  let prisma: PrismaMock;
  let repo: PrismaRefundRepository;

  beforeEach(() => {
    prisma = createPrisma();
    repo = new PrismaRefundRepository(asPrisma(prisma));
  });

  it('anula la venta: repone stock y crea la devolucion', async () => {
    prisma.sale.findUnique.mockResolvedValueOnce(saleRow);
    prisma.refund.findUnique.mockResolvedValueOnce(null);
    prisma.product.update.mockResolvedValue({});
    prisma.refund.create.mockResolvedValueOnce(refundRow);

    const refund = await repo.voidSale({ saleId: saleRow.id, voidedById: saleRow.userId, reason: 'Cliente devuelve' });

    expect(refund.number).toBe(1);
    expect(refund.total.format()).toBe('1500.00');
    expect(refund.items[0].subtotal.format()).toBe('1500.00');
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: itemRow.productId },
      data: { stock: { increment: 1 } },
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('responde 404 si la venta no existe', async () => {
    prisma.sale.findUnique.mockResolvedValueOnce(null);
    await expect(
      repo.voidSale({ saleId: 'no-existe', voidedById: saleRow.userId, reason: null }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('responde 409 si la venta ya fue anulada', async () => {
    prisma.sale.findUnique.mockResolvedValueOnce(saleRow);
    prisma.refund.findUnique.mockResolvedValueOnce(refundRow);

    await expect(
      repo.voidSale({ saleId: saleRow.id, voidedById: saleRow.userId, reason: null }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect(prisma.product.update).not.toHaveBeenCalled();
  });

  it('convierte la violacion de unicidad en 409', async () => {
    prisma.sale.findUnique.mockResolvedValueOnce(saleRow);
    prisma.refund.findUnique.mockResolvedValueOnce(null);
    prisma.product.update.mockResolvedValue({});
    prisma.refund.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002', clientVersion: '6.0.0' }),
    );

    await expect(
      repo.voidSale({ saleId: saleRow.id, voidedById: saleRow.userId, reason: null }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('propaga los errores no esperados al crear la devolucion', async () => {
    prisma.sale.findUnique.mockResolvedValueOnce(saleRow);
    prisma.refund.findUnique.mockResolvedValueOnce(null);
    prisma.product.update.mockResolvedValue({});
    prisma.refund.create.mockRejectedValueOnce(new Error('fallo inesperado'));

    await expect(
      repo.voidSale({ saleId: saleRow.id, voidedById: saleRow.userId, reason: null }),
    ).rejects.toThrow('fallo inesperado');
  });

  it('lista devoluciones con totales', async () => {
    prisma.refund.count.mockResolvedValueOnce(1);
    prisma.refund.aggregate.mockResolvedValueOnce({ _sum: { total: new Prisma.Decimal('1500.00') } });
    prisma.refund.findMany.mockResolvedValueOnce([
      { ...refundRow, _count: { items: 1 } },
    ]);

    const result = await repo.list({ page: 1, limit: 20 });

    expect(result.total).toBe(1);
    expect(result.totalAmount.format()).toBe('1500.00');
    expect(result.data[0].number).toBe(1);
    expect(result.data[0].itemsCount).toBe(1);
  });

  it('lista devoluciones con rango de fechas vacio', async () => {
    prisma.refund.count.mockResolvedValueOnce(0);
    prisma.refund.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.refund.findMany.mockResolvedValueOnce([]);

    const result = await repo.list({
      page: 1,
      limit: 20,
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
    });

    expect(result.totalAmount.format()).toBe('0.00');
    expect(result.data).toEqual([]);
  });

  it('busca una devolucion por id', async () => {
    prisma.refund.findUnique.mockResolvedValueOnce(refundRow);
    const refund = await repo.findById(refundRow.id);
    expect(refund?.id).toBe(refundRow.id);
  });

  it('devuelve null si la devolucion no existe', async () => {
    prisma.refund.findUnique.mockResolvedValueOnce(null);
    await expect(repo.findById('no-existe')).resolves.toBeNull();
  });

  it('calcula indicadores por metodo de pago y serie', async () => {
    prisma.refund.aggregate.mockResolvedValueOnce({
      _count: 2,
      _sum: { total: new Prisma.Decimal('3000.00') },
    });
    prisma.refund.groupBy.mockResolvedValueOnce([
      { paymentMethod: 'CARD', _count: 2, _sum: { total: new Prisma.Decimal('3000.00') } },
    ]);
    prisma.$queryRaw.mockResolvedValueOnce([{ date: '2026-12-15', count: 2, amount: '3000.00' }]);

    const result = await repo.indicators({
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
      groupBy: 'day',
    });

    expect(result.count).toBe(2);
    expect(result.totalAmount.format()).toBe('3000.00');
    expect(result.byPaymentMethod[0]).toEqual({
      paymentMethod: 'CARD',
      count: 2,
      amount: expect.objectContaining({ format: expect.any(Function) }),
    });
    expect(result.series[0].amount.format()).toBe('3000.00');
  });

  it('soporta indicadores sin devoluciones', async () => {
    prisma.refund.aggregate.mockResolvedValueOnce({ _count: 0, _sum: { total: null } });
    prisma.refund.groupBy.mockResolvedValueOnce([]);
    prisma.$queryRaw.mockResolvedValueOnce([]);

    const result = await repo.indicators({
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
      groupBy: 'month',
    });

    expect(result.count).toBe(0);
    expect(result.totalAmount.format()).toBe('0.00');
    expect(result.byPaymentMethod).toEqual([]);
    expect(result.series).toEqual([]);
  });

  it('aplica solo el limite superior si no se envia fecha inicial', async () => {
    prisma.refund.count.mockResolvedValueOnce(0);
    prisma.refund.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.refund.findMany.mockResolvedValueOnce([]);

    await repo.list({ page: 1, limit: 20, to: new Date('2026-12-31') });

    expect(prisma.refund.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { createdAt: { lte: new Date('2026-12-31') } } }),
    );
  });

  it('aplica solo el limite inferior si no se envia fecha final', async () => {
    prisma.refund.count.mockResolvedValueOnce(0);
    prisma.refund.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.refund.findMany.mockResolvedValueOnce([]);

    await repo.list({ page: 1, limit: 20, from: new Date('2026-12-01') });

    expect(prisma.refund.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { createdAt: { gte: new Date('2026-12-01') } } }),
    );
  });

  it('tolera agregados incompletos en los indicadores', async () => {
    prisma.refund.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.refund.groupBy.mockResolvedValueOnce([
      { paymentMethod: 'CARD', _sum: { total: null } },
    ]);
    prisma.$queryRaw.mockResolvedValueOnce([]);

    const result = await repo.indicators({
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
      groupBy: 'day',
    });

    expect(result.count).toBe(0);
    expect(result.totalAmount.format()).toBe('0.00');
    expect(result.byPaymentMethod[0].count).toBe(0);
    expect(result.byPaymentMethod[0].amount.format()).toBe('0.00');
  });
});
