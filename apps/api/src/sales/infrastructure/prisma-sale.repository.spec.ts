import { beforeEach, describe, expect, it } from '@jest/globals';
import { Prisma } from '@prisma/client';
import { Money } from '../../common/domain/money';
import { InsufficientStockError } from '../domain/sale.entity';
import { PrismaSaleRepository } from './prisma-sale.repository';
import { asPrisma, createPrisma, type PrismaMock } from '../../../test/helpers/fixtures';

const itemRow = {
  id: '44444444-4444-4444-8444-444444444444',
  productId: '22222222-2222-4222-8222-222222222222',
  productSku: 'CAF-001',
  productName: 'Cafe 500 g',
  quantity: 1,
  unitPrice: new Prisma.Decimal('1500.00'),
  subtotal: new Prisma.Decimal('1500.00'),
};

const saleRow = (overrides: Record<string, unknown> = {}) => ({
  id: '33333333-3333-4333-8333-333333333333',
  userId: '11111111-1111-4111-8111-111111111111',
  total: new Prisma.Decimal('1500.00'),
  paymentMethod: 'CASH',
  note: 'mostrador',
  createdAt: new Date('2026-12-10T00:00:00.000Z'),
  updatedById: null,
  user: { fullName: 'Administrador' },
  items: [itemRow],
  ...overrides,
});

const newSale = () => ({
  userId: '11111111-1111-4111-8111-111111111111',
  note: 'mostrador',
  paymentMethod: 'CASH' as const,
  total: Money.fromDecimal('1500.00'),
  items: [
    {
      productId: itemRow.productId,
      productSku: itemRow.productSku,
      productName: itemRow.productName,
      quantity: 1,
      unitCost: Money.fromDecimal('1000.00'),
      unitPrice: Money.fromDecimal('1500.00'),
      subtotal: Money.fromDecimal('1500.00'),
    },
  ],
});

describe('PrismaSaleRepository', () => {
  let prisma: PrismaMock;
  let repo: PrismaSaleRepository;

  beforeEach(() => {
    prisma = createPrisma();
    repo = new PrismaSaleRepository(asPrisma(prisma));
  });

  it('registra la venta y descuenta stock en transaccion', async () => {
    prisma.product.updateMany.mockResolvedValueOnce({ count: 1 });
    prisma.sale.create.mockResolvedValueOnce(saleRow());

    const sale = await repo.create(newSale());

    expect(sale.total.format()).toBe('1500.00');
    expect(sale.items[0].subtotal.format()).toBe('1500.00');
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ stock: { gte: 1 } }) }),
    );
  });

  it('lanza stock insuficiente cuando no puede descontar', async () => {
    prisma.product.updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(repo.create(newSale())).rejects.toBeInstanceOf(InsufficientStockError);
  });

  it('lista ventas con totales', async () => {
    prisma.sale.count.mockResolvedValueOnce(1);
    prisma.sale.aggregate.mockResolvedValueOnce({ _sum: { total: new Prisma.Decimal('1500.00') } });
    prisma.sale.findMany.mockResolvedValueOnce([
      { ...saleRow(), _count: { items: 1 }, paymentMethod: 'TRANSFER' },
    ]);
    prisma.sale.groupBy.mockResolvedValueOnce([
      {
        paymentMethod: 'TRANSFER',
        _sum: { total: new Prisma.Decimal('1500.00') },
        _count: { _all: 1 },
      },
    ]);

    const result = await repo.list({ page: 1, limit: 20 });

    expect(result.total).toBe(1);
    expect(result.totalAmount.format()).toBe('1500.00');
    expect(result.data[0].paymentMethod).toBe('TRANSFER');
    expect(result.data[0].itemsCount).toBe(1);
    expect(result.paymentTotals).toHaveLength(1);
    expect(result.paymentTotals[0].paymentMethod).toBe('TRANSFER');
    expect(result.paymentTotals[0].count).toBe(1);
    expect(result.paymentTotals[0].amount.format()).toBe('1500.00');
    expect(prisma.sale.count).toHaveBeenCalledWith({
      where: expect.objectContaining({ refund: { is: null } }),
    });
  });

  it('agrupa totales por forma de pago sin aplicar el filtro de pago', async () => {
    prisma.sale.count.mockResolvedValueOnce(0);
    prisma.sale.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.sale.findMany.mockResolvedValueOnce([]);
    prisma.sale.groupBy.mockResolvedValueOnce([]);

    await repo.list({ page: 1, limit: 20, paymentMethod: 'CARD' });

    expect(prisma.sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ paymentMethod: 'CARD', refund: { is: null } }),
      }),
    );
    const groupByArgs = prisma.sale.groupBy.mock.calls[0][0] as { where: Record<string, unknown> };
    expect(groupByArgs.where.paymentMethod).toBeUndefined();
    expect(groupByArgs.where.refund).toEqual({ is: null });
  });

  it('lista con rango de fechas y usuario', async () => {
    prisma.sale.count.mockResolvedValueOnce(0);
    prisma.sale.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.sale.findMany.mockResolvedValueOnce([]);

    const result = await repo.list({
      page: 1,
      limit: 20,
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
      userId: '11111111-1111-4111-8111-111111111111',
    });

    expect(result.totalAmount.format()).toBe('0.00');
    expect(result.data).toEqual([]);
  });

  it('busca una venta por id', async () => {
    prisma.sale.findUnique.mockResolvedValueOnce(saleRow());
    const sale = await repo.findById(saleRow().id);
    expect(sale?.userName).toBe('Administrador');
  });

  it('devuelve null si la venta no existe', async () => {
    prisma.sale.findUnique.mockResolvedValueOnce(null);
    await expect(repo.findById('no-existe')).resolves.toBeNull();
  });

  it('calcula indicadores con serie y top', async () => {
    prisma.sale.aggregate.mockResolvedValueOnce({
      _count: 2,
      _sum: { total: new Prisma.Decimal('3000.00') },
    });
    prisma.saleItem.groupBy.mockResolvedValueOnce([
      { productId: itemRow.productId, _sum: { quantity: 2, subtotal: new Prisma.Decimal('3000.00') } },
    ]);
    prisma.product.findMany.mockResolvedValueOnce([{ id: itemRow.productId, name: 'Cafe 500 g' }]);
    prisma.$queryRaw
      .mockResolvedValueOnce([{ cost: '1800.00' }])
      .mockResolvedValueOnce([{ method: 'CASH', count: 2, amount: '3000.00' }])
      .mockResolvedValueOnce([{ date: '2026-12-10', count: 2, amount: '3000.00', cost: '1800.00' }]);

    const result = await repo.indicators({
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
      groupBy: 'day',
      topLimit: 5,
    });

    expect(result.count).toBe(2);
    expect(result.totalAmount.format()).toBe('3000.00');
    expect(result.costAmount.format()).toBe('1800.00');
    expect(result.profitAmount.format()).toBe('1200.00');
    expect(result.payments[0].method).toBe('CASH');
    expect(result.top[0].name).toBe('Cafe 500 g');
    expect(result.series[0].amount.format()).toBe('3000.00');
    expect(result.series[0].profit.format()).toBe('1200.00');
  });

  it('soporta indicadores sin ventas', async () => {
    prisma.sale.aggregate.mockResolvedValueOnce({ _count: 0, _sum: { total: null } });
    prisma.saleItem.groupBy.mockResolvedValueOnce([]);
    prisma.product.findMany.mockResolvedValueOnce([]);
    prisma.$queryRaw
      .mockResolvedValueOnce([{ cost: '0' }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    const result = await repo.indicators({
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
      groupBy: 'month',
      topLimit: 5,
    });

    expect(result.count).toBe(0);
    expect(result.totalAmount.format()).toBe('0.00');
    expect(result.top).toEqual([]);
    expect(result.series).toEqual([]);
  });

  it('incluye el codigo de devolucion al buscar una venta anulada', async () => {
    prisma.sale.findUnique.mockResolvedValueOnce(saleRow({ refund: { number: 7 } }));

    const sale = await repo.findById(saleRow().id);

    expect(sale?.voided).toBe(true);
    expect(sale?.refundCode).toBe('DEV-000007');
  });

  it('aplica busqueda y rango de fechas en el listado', async () => {
    prisma.sale.count.mockResolvedValueOnce(1);
    prisma.sale.aggregate.mockResolvedValueOnce({
      _sum: { total: new Prisma.Decimal('1500.00') },
    });
    prisma.sale.findMany.mockResolvedValueOnce([{ ...saleRow(), _count: { items: 1 } }]);
    prisma.sale.groupBy.mockResolvedValueOnce([
      { paymentMethod: 'CASH', _sum: { total: null }, _count: { _all: 0 } },
    ]);

    const result = await repo.list({
      page: 1,
      limit: 20,
      search: 'cafe',
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
    });

    expect(prisma.sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.any(Array),
          createdAt: { gte: new Date('2026-12-01'), lte: new Date('2026-12-31') },
        }),
      }),
    );
    expect(result.paymentTotals[0].amount.format()).toBe('0.00');
  });

  it('aplica solo el limite inferior si no se envia fecha final', async () => {
    prisma.sale.count.mockResolvedValueOnce(0);
    prisma.sale.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.sale.findMany.mockResolvedValueOnce([]);
    prisma.sale.groupBy.mockResolvedValueOnce([]);

    await repo.list({ page: 1, limit: 20, from: new Date('2026-12-01') });

    expect(prisma.sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ createdAt: { gte: new Date('2026-12-01') } }),
      }),
    );
  });

  it('aplica solo el limite superior si no se envia fecha inicial', async () => {
    prisma.sale.count.mockResolvedValueOnce(0);
    prisma.sale.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.sale.findMany.mockResolvedValueOnce([]);
    prisma.sale.groupBy.mockResolvedValueOnce([]);

    await repo.list({ page: 1, limit: 20, to: new Date('2026-12-31') });

    expect(prisma.sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ createdAt: { lte: new Date('2026-12-31') } }),
      }),
    );
  });

  it('tolera agregados incompletos en los indicadores', async () => {
    prisma.sale.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.saleItem.groupBy.mockResolvedValueOnce([
      { productId: 'producto-sin-nombre', _sum: { quantity: null, subtotal: null } },
    ]);
    prisma.product.findMany.mockResolvedValueOnce([]);
    prisma.refund.aggregate.mockResolvedValueOnce({ _sum: { total: null } });
    prisma.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    const result = await repo.indicators({
      from: new Date('2026-12-01'),
      to: new Date('2026-12-31'),
      groupBy: 'day',
      topLimit: 5,
    });

    expect(result.count).toBe(0);
    expect(result.voidedCount).toBe(0);
    expect(result.costAmount.format()).toBe('0.00');
    expect(result.top[0].name).toBe('');
    expect(result.top[0].quantity).toBe(0);
    expect(result.top[0].amount.format()).toBe('0.00');
  });
});
