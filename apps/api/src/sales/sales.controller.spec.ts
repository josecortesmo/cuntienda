import { describe, expect, it } from '@jest/globals';
import { SalesController } from './sales.controller';
import { actor, fn } from '../../test/helpers/fixtures';

describe('SalesController', () => {
  const service = {
    create: fn({}),
    list: fn({}),
    indicators: fn({}),
    findOne: fn({}),
  };
  const refunds = { voidSale: fn({}) };
  const controller = new SalesController(service as never, refunds as never);
  const saleId = '33333333-3333-4333-8333-333333333333';

  it('delega la creacion de la venta', async () => {
    await controller.create({ items: [{ productId: '22222222-2222-4222-8222-222222222222', quantity: 1 }] }, actor);
    expect(service.create).toHaveBeenCalledWith(expect.any(Object), actor.id);
  });

  it('delega la anulacion en RefundsService', async () => {
    await controller.voidSale(saleId, { reason: 'prueba' }, actor);
    expect(refunds.voidSale).toHaveBeenCalledWith(saleId, { reason: 'prueba' }, actor.id);
  });

  it('delega el listado', async () => {
    await controller.list({ page: 1 });
    expect(service.list).toHaveBeenCalledWith({ page: 1 });
  });

  it('delega los indicadores', async () => {
    await controller.indicators({ groupBy: 'day' });
    expect(service.indicators).toHaveBeenCalledWith({ groupBy: 'day' });
  });

  it('delega el detalle', async () => {
    await controller.findOne(saleId);
    expect(service.findOne).toHaveBeenCalledWith(saleId);
  });
});
