import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../shared/api/http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../shared/api/http')>();
  return { ...actual, request: vi.fn() };
});

import { request } from '../../../shared/api/http';
import { productsApi } from './productsApi';

const requestMock = vi.mocked(request);

beforeEach(() => requestMock.mockReset());

describe('productsApi', () => {
  it('lista productos con los filtros serializados en la ruta', async () => {
    const result = { data: [], meta: { page: 2, limit: 20, total: 0, totalPages: 1 } };
    requestMock.mockResolvedValue(result as never);

    await expect(productsApi.list({
      page: 2,
      limit: 20,
      search: 'cafe',
      isActive: false,
      lowStock: true,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    })).resolves.toEqual(result);

    expect(requestMock).toHaveBeenCalledWith(
      '/api/products?page=2&limit=20&search=cafe&isActive=false&lowStock=true&sortBy=createdAt&sortOrder=desc',
    );
  });

  it('crea productos con POST y el payload recibido', async () => {
    const payload = { sku: 'CAF-500', name: 'Café molido', cost: 8000, price: 12000, stock: 28, minStock: 5 };
    const result = { id: 'p1', ...payload };
    requestMock.mockResolvedValue(result as never);

    await expect(productsApi.create(payload)).resolves.toEqual(result);
    expect(requestMock).toHaveBeenCalledWith('/api/products', { method: 'POST', body: payload });
  });

  it('actualiza productos con PATCH, incluidos cambios parciales de estado', async () => {
    const payload = { isActive: true };
    requestMock.mockResolvedValue({ ...payload } as never);

    await productsApi.update('p1', payload);

    expect(requestMock).toHaveBeenCalledWith('/api/products/p1', { method: 'PATCH', body: payload });
  });

  it('desactiva productos con DELETE', async () => {
    requestMock.mockResolvedValue(undefined as never);

    await expect(productsApi.deactivate('p1')).resolves.toBeUndefined();
    expect(requestMock).toHaveBeenCalledWith('/api/products/p1', { method: 'DELETE' });
  });
});
