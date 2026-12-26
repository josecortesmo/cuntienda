import { describe, expect, it } from '@jest/globals';
import { ProductsController } from './products.controller';
import { actor, fn } from '../../test/helpers/fixtures';

describe('ProductsController', () => {
  const service = {
    list: fn({}),
    lowStock: fn({}),
    create: fn({}),
    findOne: fn({}),
    update: fn({}),
    deactivate: fn(undefined),
  };
  const controller = new ProductsController(service as never);
  const id = '22222222-2222-4222-8222-222222222222';

  it('delega el listado', async () => {
    await controller.list({ page: 1 });
    expect(service.list).toHaveBeenCalledWith({ page: 1 });
  });

  it('delega el bajo stock', async () => {
    await controller.lowStock({});
    expect(service.lowStock).toHaveBeenCalledWith({});
  });

  it('delega la creacion con el actor', async () => {
    await controller.create({ sku: 'CAF-001', name: 'Cafe', cost: 1, price: 2, stock: 3, minStock: 1 }, actor);
    expect(service.create).toHaveBeenCalledWith(expect.any(Object), actor.id);
  });

  it('delega la busqueda', async () => {
    await controller.findOne(id);
    expect(service.findOne).toHaveBeenCalledWith(id);
  });

  it('delega la actualizacion', async () => {
    await controller.update(id, { price: 3 }, actor);
    expect(service.update).toHaveBeenCalledWith(id, { price: 3 }, actor.id);
  });

  it('delega la desactivacion', async () => {
    await controller.deactivate(id, actor);
    expect(service.deactivate).toHaveBeenCalledWith(id, actor.id);
  });
});
