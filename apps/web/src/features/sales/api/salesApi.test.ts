import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ request: vi.fn(), toQuery: vi.fn() }));
vi.mock('../../../shared/api/http', () => ({ request: mocks.request, toQuery: mocks.toQuery }));

import { salesApi } from './salesApi';

describe('salesApi', () => {
  beforeEach(() => {
    mocks.request.mockReset();
    mocks.toQuery.mockReset();
  });

  it('crea ventas mediante POST con los artículos, la nota y el pago', async () => {
    const payload = { items: [{ productId: 'p1', quantity: 2 }], note: 'Cliente frecuente', paymentMethod: 'CARD' as const };
    const result = { id: 'sale-1' };
    mocks.request.mockResolvedValue(result);

    await expect(salesApi.create(payload)).resolves.toBe(result);
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith('/api/sales', { method: 'POST', body: payload });
  });

  it('construye el listado con filtros y delega el query string', async () => {
    const params = { page: 2, limit: 10, from: '2026-12-01', to: '2026-12-24', userId: 'u1', search: 'jamón', paymentMethod: 'CASH' as const };
    const result = { data: [] };
    mocks.toQuery.mockReturnValue('?page=2&limit=10&search=jam%C3%B3n');
    mocks.request.mockResolvedValue(result);

    await expect(salesApi.list(params)).resolves.toBe(result);
    expect(mocks.toQuery).toHaveBeenCalledWith(params);
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith('/api/sales?page=2&limit=10&search=jam%C3%B3n');
  });

  it('consulta una venta por su identificador', async () => {
    const result = { id: 'sale-1' };
    mocks.request.mockResolvedValue(result);

    await expect(salesApi.findOne('sale-1')).resolves.toBe(result);
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith('/api/sales/sale-1');
  });

  it('consulta indicadores con sus filtros', async () => {
    const params = { from: '2026-12-01', to: '2026-12-24', groupBy: 'month' as const, topLimit: 5 };
    const result = { salesCount: 4 };
    mocks.toQuery.mockReturnValue('?from=2026-12-01&to=2026-12-24&groupBy=month&topLimit=5');
    mocks.request.mockResolvedValue(result);

    await expect(salesApi.indicators(params)).resolves.toBe(result);
    expect(mocks.toQuery).toHaveBeenCalledWith(params);
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith('/api/sales/indicators?from=2026-12-01&to=2026-12-24&groupBy=month&topLimit=5');
  });

  it('anula una venta y recorta el motivo antes de enviarlo', async () => {
    const result = { code: 'DEV-0001' };
    mocks.request.mockResolvedValue(result);

    await expect(salesApi.voidSale('sale-1', '  Error de caja  ')).resolves.toBe(result);
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith('/api/sales/sale-1/void', {
      method: 'POST', body: { reason: 'Error de caja' },
    });
  });

  it('envía motivo indefinido si la razón de anulación queda vacía', async () => {
    mocks.request.mockResolvedValue({ code: 'DEV-0001' });

    await salesApi.voidSale('sale-1', '   ');
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith('/api/sales/sale-1/void', {
      method: 'POST', body: { reason: undefined },
    });
  });
});
