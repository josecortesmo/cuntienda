import { beforeEach, describe, expect, it } from '@jest/globals';
import { ConflictError, NotFoundError } from '../../common/domain/errors';
import { Money } from '../../common/domain/money';
import { InsufficientStockError } from '../domain/sale.entity';
import { SalesService } from './sales.service';
import {
  actor,
  createAudit,
  createProductRepo,
  createSaleRepo,
  saleEntity,
  saleProduct,
  saleSummary,
  type ProductRepositoryFake,
  type SaleRepositoryFake,
} from '../../../test/helpers/fixtures';

describe('SalesService', () => {
  let sales: SaleRepositoryFake;
  let products: ProductRepositoryFake;
  let audit: ReturnType<typeof createAudit>;
  let service: SalesService;

  beforeEach(() => {
    sales = createSaleRepo();
    products = createProductRepo();
    audit = createAudit();
    service = new SalesService(sales as never, products as never, audit as never);
  });

  it('registra una venta con el total calculado', async () => {
    products.findForSale.mockResolvedValueOnce([saleProduct()]);
    sales.create.mockResolvedValueOnce(saleEntity());

    const result = await service.create(
      { items: [{ productId: saleProduct().id, quantity: 1 }], note: 'mostrador' },
      actor.id,
    );

    expect(result.total).toBe('1500.00');
    expect(result.paymentMethod).toBe('CASH');
    expect(sales.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: actor.id, paymentMethod: 'CASH' }),
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.any(String),
      'SALE',
      'SALE',
      expect.any(String),
      expect.objectContaining({ total: '1500.00' }),
    );
  });

  it('multiplica el precio por la cantidad', async () => {
    products.findForSale.mockResolvedValueOnce([saleProduct()]);
    sales.create.mockResolvedValueOnce(saleEntity({ total: Money.fromDecimal('4500.00') }));

    await service.create({ items: [{ productId: saleProduct().id, quantity: 3 }] }, actor.id);

    expect(sales.create).toHaveBeenCalledWith(
      expect.objectContaining({ total: expect.objectContaining({ format: expect.any(Function) }) }),
    );
    const input = sales.create.mock.calls[0][0] as { total: Money; items: Array<{ subtotal: Money }> };
    expect(input.total.format()).toBe('4500.00');
    expect(input.items[0].subtotal.format()).toBe('4500.00');
  });

  it('rechaza productos repetidos en la misma venta', async () => {
    await expect(
      service.create(
        {
          items: [
            { productId: saleProduct().id, quantity: 1 },
            { productId: saleProduct().id, quantity: 2 },
          ],
        },
        actor.id,
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('rechaza productos inexistentes o inactivos', async () => {
    products.findForSale.mockResolvedValueOnce([]);
    await expect(
      service.create({ items: [{ productId: saleProduct().id, quantity: 1 }] }, actor.id),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('convierte el stock insuficiente en 409', async () => {
    products.findForSale.mockResolvedValueOnce([saleProduct()]);
    sales.create.mockRejectedValueOnce(new InsufficientStockError('Cafe 500 g'));

    await expect(
      service.create({ items: [{ productId: saleProduct().id, quantity: 99 }] }, actor.id),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('lista ventas con totales', async () => {
    sales.list.mockResolvedValueOnce({
      data: [saleSummary()],
      total: 1,
      totalAmount: Money.fromDecimal('1500.00'),
      paymentTotals: [
        { paymentMethod: 'CASH', count: 1, amount: Money.fromDecimal('500.00') },
        { paymentMethod: 'TRANSFER', count: 1, amount: Money.fromDecimal('1000.00') },
      ],
    });

    const result = await service.list({ page: 1, limit: 20 });

    expect(result.totals).toEqual({
      count: 1,
      amount: '1500.00',
      byPaymentMethod: [
        { paymentMethod: 'CASH', count: 1, amount: '500.00' },
        { paymentMethod: 'TRANSFER', count: 1, amount: '1000.00' },
      ],
      allPayments: { count: 2, amount: '1500.00' },
    });
    expect(result.data[0]).toEqual(
      expect.objectContaining({ total: '1500.00', paymentMethod: 'TRANSFER', itemsCount: 1 }),
    );
  });

  it('devuelve el detalle de una venta', async () => {
    sales.findById.mockResolvedValueOnce(saleEntity());
    const result = await service.findOne(saleEntity().id);
    expect(result.items.length).toBe(1);
    expect(result.items[0].unitPrice).toBe('1500.00');
  });

  it('responde 404 si la venta no existe', async () => {
    sales.findById.mockResolvedValueOnce(null);
    await expect(service.findOne('no-existe')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('calcula los indicadores del periodo', async () => {
    sales.indicators.mockResolvedValueOnce({
      count: 2,
      totalAmount: Money.fromDecimal('3000.00'),
      costAmount: Money.fromDecimal('1800.00'),
      profitAmount: Money.fromDecimal('1200.00'),
      voidedCount: 1,
      voidedAmount: Money.fromDecimal('1500.00'),
      top: [{ productId: saleProduct().id, name: 'Cafe 500 g', quantity: 2, amount: Money.fromDecimal('3000.00') }],
      series: [
        {
          date: '2026-12-10',
          count: 2,
          amount: Money.fromDecimal('3000.00'),
          cost: Money.fromDecimal('1800.00'),
          profit: Money.fromDecimal('1200.00'),
        },
      ],
      payments: [{ method: 'CASH', count: 2, amount: Money.fromDecimal('3000.00') }],
    });

    const result = await service.indicators({ groupBy: 'day', topLimit: 5 });

    expect(result.salesCount).toBe(2);
    expect(result.averageTicket).toBe('1500.00');
    expect(result.costAmount).toBe('1800.00');
    expect(result.profitAmount).toBe('1200.00');
    expect(result.marginPercent).toBe(40);
    expect(result.payments[0].method).toBe('CASH');
    expect(result.voidedCount).toBe(1);
    expect(result.voidedAmount).toBe('1500.00');
    expect(result.topProducts[0].name).toBe('Cafe 500 g');
    expect(result.series[0].amount).toBe('3000.00');
    expect(result.series[0].profit).toBe('1200.00');
  });
});
