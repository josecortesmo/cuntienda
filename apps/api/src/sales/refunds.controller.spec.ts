import { describe, expect, it } from '@jest/globals';
import { fn } from '../../test/helpers/fixtures';
import { RefundsController } from './refunds.controller';

describe('RefundsController', () => {
  const service = {
    list: fn({}),
    indicators: fn({}),
    findOne: fn({}),
  };
  const controller = new RefundsController(service as never);
  const refundId = '55555555-5555-4555-8555-555555555555';

  it('delega el listado', async () => {
    await controller.list({ page: 1 });
    expect(service.list).toHaveBeenCalledWith({ page: 1 });
  });

  it('delega los indicadores', async () => {
    await controller.indicators({ groupBy: 'day' });
    expect(service.indicators).toHaveBeenCalledWith({ groupBy: 'day' });
  });

  it('delega el detalle', async () => {
    await controller.findOne(refundId);
    expect(service.findOne).toHaveBeenCalledWith(refundId);
  });
});
