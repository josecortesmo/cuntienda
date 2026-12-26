import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ request: vi.fn(), toQuery: vi.fn() }));
vi.mock('../../../shared/api/http', () => ({ request: mocks.request, toQuery: mocks.toQuery }));

import { refundsApi } from './refundsApi';

describe('refundsApi', () => {
  beforeEach(() => {
    mocks.request.mockReset();
    mocks.toQuery.mockReset();
  });

  it('construye el listado de devoluciones con sus filtros', async () => {
    const params = { page: 2, limit: 10, from: '2026-12-01', to: '2026-12-24' };
    const result = { data: [], totals: { count: 0, amount: '0.00' } };
    mocks.toQuery.mockReturnValue('?page=2&limit=10&from=2026-12-01&to=2026-12-24');
    mocks.request.mockResolvedValue(result);

    await expect(refundsApi.list(params)).resolves.toBe(result);
    expect(mocks.toQuery).toHaveBeenCalledWith(params);
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith('/api/refunds?page=2&limit=10&from=2026-12-01&to=2026-12-24');
  });

  it('consulta el detalle de una devolución por identificador', async () => {
    const result = { id: 'refund-1', saleId: 'sale-1' };
    mocks.request.mockResolvedValue(result);

    await expect(refundsApi.findOne('refund-1')).resolves.toBe(result);
    expect(mocks.request).toHaveBeenCalledExactlyOnceWith('/api/refunds/refund-1');
  });
});
