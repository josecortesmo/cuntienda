import { beforeEach, describe, expect, it } from '@jest/globals';
import { ConflictError, NotFoundError } from '../../common/domain/errors';
import { ProductsService } from './products.service';
import {
  actor,
  createAudit,
  createProductRepo,
  productEntity,
  type ProductRepositoryFake,
} from '../../../test/helpers/fixtures';

describe('ProductsService', () => {
  let products: ProductRepositoryFake;
  let service: ProductsService;

  beforeEach(() => {
    products = createProductRepo();
    service = new ProductsService(products as never, createAudit() as never);
  });

  it('lista productos con formato de dinero', async () => {
    products.list.mockResolvedValueOnce({ data: [productEntity()], total: 1 });

    const result = await service.list({ sortBy: 'price', sortOrder: 'asc', search: 'cafe', isActive: true });

    expect(result.data[0]).toEqual(
      expect.objectContaining({ cost: '1000.00', price: '1500.00', lowStock: false }),
    );
    expect(result.meta.total).toBe(1);
    expect(products.list).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      search: 'cafe',
      isActive: true,
      lowStock: undefined,
      sortBy: 'price',
      sortOrder: 'asc',
    });
  });

  it('lista sin filtros', async () => {
    products.list.mockResolvedValueOnce({ data: [], total: 0 });
    const result = await service.list({});
    expect(result.data).toEqual([]);
  });

  it('marca el bajo stock', async () => {
    products.list.mockResolvedValueOnce({ data: [productEntity({ stock: 1, minStock: 2, lowStock: true })], total: 1 });
    const result = await service.list({ lowStock: true });
    expect(result.data[0].lowStock).toBe(true);
  });

  it('delega el bajo stock en list', async () => {
    products.list.mockResolvedValueOnce({ data: [], total: 0 });
    const result = await service.lowStock({});
    expect(result.data).toEqual([]);
    expect(products.list).toHaveBeenCalledWith(expect.objectContaining({ lowStock: true }));
  });

  it('crea un producto', async () => {
    products.create.mockResolvedValueOnce(productEntity());
    const result = await service.create(
      { sku: 'CAF-001', name: 'Cafe 500 g', cost: 1000, price: 1500, stock: 5, minStock: 2 },
      actor.id,
    );
    expect(result.sku).toBe('CAF-001');
  });

  it('rechaza un SKU duplicado', async () => {
    products.findBySku.mockResolvedValueOnce(productEntity());
    await expect(
      service.create(
        { sku: 'CAF-001', name: 'Cafe 500 g', cost: 1000, price: 1500, stock: 5, minStock: 2 },
        actor.id,
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('busca un producto existente', async () => {
    products.findById.mockResolvedValueOnce(productEntity());
    const result = await service.findOne(productEntity().id);
    expect(result.cost).toBe('1000.00');
  });

  it('responde 404 si el producto no existe', async () => {
    products.findById.mockResolvedValueOnce(null);
    await expect(service.findOne('no-existe')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('actualiza un producto', async () => {
    products.findById.mockResolvedValueOnce(productEntity());
    products.findBySku.mockResolvedValueOnce(null);
    products.update.mockResolvedValueOnce(productEntity({ sku: 'CAF-002' }));

    const result = await service.update(productEntity().id, { sku: 'CAF-002', price: 1600 }, actor.id);

    expect(result.sku).toBe('CAF-002');
  });

  it('rechaza un SKU duplicado en la actualizacion', async () => {
    products.findById.mockResolvedValueOnce(productEntity());
    products.findBySku.mockResolvedValueOnce(productEntity({ id: 'otro', sku: 'CAF-003' }));

    await expect(service.update(productEntity().id, { sku: 'CAF-003' }, actor.id)).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it('responde 404 al actualizar un producto inexistente', async () => {
    products.findById.mockResolvedValueOnce(null);
    await expect(service.update('no-existe', { price: 10 }, actor.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('desactiva un producto', async () => {
    products.findById.mockResolvedValueOnce(productEntity());
    await service.deactivate(productEntity().id, actor.id);
    expect(products.update).toHaveBeenCalledWith(
      productEntity().id,
      expect.objectContaining({ isActive: false }),
    );
  });

  it('responde 404 al desactivar un producto inexistente', async () => {
    products.findById.mockResolvedValueOnce(null);
    await expect(service.deactivate('no-existe', actor.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('no consulta duplicados si el SKU no cambia', async () => {
    products.findById.mockResolvedValueOnce(productEntity());
    products.update.mockResolvedValueOnce(productEntity());

    await service.update(productEntity().id, { sku: productEntity().sku }, actor.id);

    expect(products.findBySku).not.toHaveBeenCalled();
  });
});
