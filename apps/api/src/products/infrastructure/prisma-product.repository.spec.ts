import { beforeEach, describe, expect, it } from '@jest/globals';
import { Prisma } from '@prisma/client';
import { PrismaProductRepository } from './prisma-product.repository';
import { asPrisma, createPrisma, type PrismaMock } from '../../../test/helpers/fixtures';

const row = (overrides: Record<string, unknown> = {}) => ({
  id: '22222222-2222-4222-8222-222222222222',
  sku: 'CAF-001',
  name: 'Cafe 500 g',
  cost: new Prisma.Decimal('1000.00'),
  price: new Prisma.Decimal('1500.00'),
  stock: 5,
  minStock: 2,
  isActive: true,
  createdById: '11111111-1111-4111-8111-111111111111',
  updatedById: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  ...overrides,
});

describe('PrismaProductRepository', () => {
  let prisma: PrismaMock;
  let repo: PrismaProductRepository;

  beforeEach(() => {
    prisma = createPrisma();
    repo = new PrismaProductRepository(asPrisma(prisma));
  });

  it('lista con orden y paginacion', async () => {
    prisma.product.count.mockResolvedValueOnce(1);
    prisma.product.findMany.mockResolvedValueOnce([row()]);

    const result = await repo.list({ page: 1, limit: 20, sortBy: 'price', sortOrder: 'asc', isActive: true });

    expect(result.total).toBe(1);
    expect(result.data[0].price.format()).toBe('1500.00');
    expect(result.data[0].lowStock).toBe(false);
  });

  it('filtra por bajo stock con SQL', async () => {
    prisma.$queryRaw.mockResolvedValueOnce([{ id: row().id }]);
    prisma.product.count.mockResolvedValueOnce(1);
    prisma.product.findMany.mockResolvedValueOnce([row({ stock: 1 })]);

    const result = await repo.list({ page: 1, limit: 20, lowStock: true });

    expect(result.data[0].lowStock).toBe(true);
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('busca por id y por SKU', async () => {
    prisma.product.findUnique.mockResolvedValueOnce(row());
    await expect(repo.findById(row().id)).resolves.toMatchObject({ sku: 'CAF-001' });

    prisma.product.findUnique.mockResolvedValueOnce(row());
    await expect(repo.findBySku('CAF-001')).resolves.toMatchObject({ id: row().id });
  });

  it('devuelve null si no encuentra', async () => {
    prisma.product.findUnique.mockResolvedValueOnce(null);
    await expect(repo.findById('no-existe')).resolves.toBeNull();

    prisma.product.findUnique.mockResolvedValueOnce(null);
    await expect(repo.findBySku('NADA')).resolves.toBeNull();
  });

  it('devuelve productos activos para venta', async () => {
    prisma.product.findMany.mockResolvedValueOnce([row()]);

    const result = await repo.findForSale([row().id]);

    expect(result[0].price.format()).toBe('1500.00');
    expect(result[0].stock).toBe(5);
  });

  it('crea un producto con decimales', async () => {
    prisma.product.create.mockResolvedValueOnce(row());

    const product = await repo.create({
      sku: 'CAF-001',
      name: 'Cafe 500 g',
      cost: 1000,
      price: 1500,
      stock: 5,
      minStock: 2,
      createdById: row().createdById,
    });

    expect(product.cost.format()).toBe('1000.00');
    expect(prisma.product.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ sku: 'CAF-001' }) }),
    );
  });

  it('actualiza solo los campos enviados', async () => {
    prisma.product.update.mockResolvedValueOnce(row({ sku: 'CAF-002' }));

    const product = await repo.update(row().id, { sku: 'CAF-002', updatedById: row().createdById });

    expect(product.sku).toBe('CAF-002');
    expect(prisma.product.update).toHaveBeenCalledTimes(1);
  });

  it('actualiza precios, stock y estado', async () => {
    prisma.product.update.mockResolvedValueOnce(row({ isActive: false }));

    await repo.update(row().id, {
      name: 'Nuevo',
      cost: 10,
      price: 20,
      stock: 1,
      minStock: 1,
      isActive: false,
      updatedById: row().createdById,
    });

    expect(prisma.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ name: 'Nuevo', stock: 1, isActive: false }),
      }),
    );
  });

  it('busca por texto en SKU o nombre', async () => {
    prisma.product.count.mockResolvedValueOnce(1);
    prisma.product.findMany.mockResolvedValueOnce([row()]);

    await repo.list({ page: 1, limit: 20, search: 'cafe' });

    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [
            { sku: { contains: 'cafe', mode: 'insensitive' } },
            { name: { contains: 'cafe', mode: 'insensitive' } },
          ],
        }),
      }),
    );
  });
});
