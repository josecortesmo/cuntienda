import { beforeEach, describe, expect, it } from '@jest/globals';
import { NotFoundError } from '../../common/domain/errors';
import { Money } from '../../common/domain/money';
import {
  actor,
  createAudit,
  createRefundRepo,
  refundEntity,
  refundSummary,
  type RefundRepositoryFake,
} from '../../../test/helpers/fixtures';
import { RefundsService } from './refunds.service';

describe('RefundsService', () => {
  let refunds: RefundRepositoryFake;
  let audit: ReturnType<typeof createAudit>;
  let service: RefundsService;

  beforeEach(() => {
    refunds = createRefundRepo();
    audit = createAudit();
    service = new RefundsService(refunds as never, audit as never);
  });

  it('anula una venta y registra auditoria VOID', async () => {
    refunds.voidSale.mockResolvedValueOnce(refundEntity());

    const result = await service.voidSale(refundEntity().saleId, { reason: 'Cliente devuelve' }, actor.id);

    expect(result.number).toBe(1);
    expect(result.code).toBe('DEV-000001');
    expect(result.total).toBe('1500.00');
    expect(result.itemsCount).toBe(1);
    expect(result.items[0].unitPrice).toBe('1500.00');
    expect(refunds.voidSale).toHaveBeenCalledWith({
      saleId: refundEntity().saleId,
      voidedById: actor.id,
      reason: 'Cliente devuelve',
    });
    expect(audit.log).toHaveBeenCalledWith(
      actor.id,
      'VOID',
      'SALE',
      refundEntity().id,
      expect.objectContaining({ number: 1, total: '1500.00', paymentMethod: 'CASH', items: 1 }),
    );
  });

  it('anula sin motivo', async () => {
    refunds.voidSale.mockResolvedValueOnce(refundEntity({ reason: null }));

    const result = await service.voidSale(refundEntity().saleId, {}, actor.id);

    expect(result.reason).toBeNull();
    expect(refunds.voidSale).toHaveBeenCalledWith(expect.objectContaining({ reason: null }));
  });

  it('lista devoluciones con totales', async () => {
    refunds.list.mockResolvedValueOnce({
      data: [refundSummary()],
      total: 1,
      totalAmount: Money.fromDecimal('1500.00'),
    });

    const result = await service.list({ page: 1, limit: 20 });

    expect(result.totals).toEqual({ count: 1, amount: '1500.00' });
    expect(result.data[0].code).toBe('DEV-000001');
    expect(result.data[0].voidedByName).toBe('Administrador');
  });

  it('devuelve el detalle de una devolucion', async () => {
    refunds.findById.mockResolvedValueOnce(refundEntity());
    const result = await service.findOne(refundEntity().id);
    expect(result.items.length).toBe(1);
  });

  it('responde 404 si la devolucion no existe', async () => {
    refunds.findById.mockResolvedValueOnce(null);
    await expect(service.findOne('no-existe')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('calcula indicadores de devoluciones', async () => {
    refunds.indicators.mockResolvedValueOnce({
      count: 2,
      totalAmount: Money.fromDecimal('3000.00'),
      byPaymentMethod: [{ paymentMethod: 'CARD', count: 2, amount: Money.fromDecimal('3000.00') }],
      series: [{ date: '2026-12-15', count: 2, amount: Money.fromDecimal('3000.00') }],
    });

    const result = await service.indicators({ groupBy: 'day' });

    expect(result.refundsCount).toBe(2);
    expect(result.averageAmount).toBe('1500.00');
    expect(result.byPaymentMethod[0]).toEqual({ paymentMethod: 'CARD', count: 2, amount: '3000.00' });
    expect(result.series[0].amount).toBe('3000.00');
  });

  it('promedia en cero cuando no hay devoluciones', async () => {
    refunds.indicators.mockResolvedValueOnce({
      count: 0,
      totalAmount: Money.zero(),
      byPaymentMethod: [],
      series: [],
    });

    const result = await service.indicators({});

    expect(result.averageAmount).toBe('0.00');
  });

  it('lista con paginacion por defecto y fechas opcionales', async () => {
    refunds.list.mockResolvedValueOnce({
      data: [refundSummary()],
      total: 1,
      totalAmount: Money.fromDecimal('1500.00'),
    });

    const result = await service.list({});

    expect(refunds.list).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      from: undefined,
      to: undefined,
    });
    expect(result.meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });
  });

  it('envia el rango de fechas al listado de devoluciones', async () => {
    refunds.list.mockResolvedValueOnce({ data: [], total: 0, totalAmount: Money.zero() });

    await service.list({
      from: '2026-12-01T00:00:00.000Z',
      to: '2026-12-31T23:59:59.000Z',
    });

    expect(refunds.list).toHaveBeenCalledWith(
      expect.objectContaining({
        from: new Date('2026-12-01T00:00:00.000Z'),
        to: new Date('2026-12-31T23:59:59.000Z'),
      }),
    );
  });

  it('respeta las fechas solicitadas en los indicadores de devoluciones', async () => {
    refunds.indicators.mockResolvedValueOnce({
      count: 0,
      totalAmount: Money.zero(),
      byPaymentMethod: [],
      series: [],
    });

    await service.indicators({
      from: '2026-12-01T00:00:00.000Z',
      to: '2026-12-31T23:59:59.000Z',
      groupBy: 'day',
    });

    expect(refunds.indicators).toHaveBeenCalledWith({
      from: new Date('2026-12-01T00:00:00.000Z'),
      to: new Date('2026-12-31T23:59:59.000Z'),
      groupBy: 'day',
    });
  });
});
