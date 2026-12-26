import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  toQuery: vi.fn(),
}));

vi.mock('../../../shared/api/http', () => ({
  request: mocks.request,
  toQuery: mocks.toQuery,
}));

import { usersApi } from './usersApi';

describe('usersApi', () => {
  beforeEach(() => {
    mocks.request.mockReset();
    mocks.toQuery.mockReset();
  });

  it('construye el GET de listado con filtros y delega la query', async () => {
    const params = { page: 2, limit: 20, search: 'caja', role: 'CASHIER' as const, isActive: false };
    const result = { data: [], meta: { page: 2, limit: 20, total: 0, totalPages: 1 } };
    mocks.toQuery.mockReturnValue('?page=2&limit=20&search=caja&role=CASHIER&isActive=false');
    mocks.request.mockResolvedValue(result);

    await expect(usersApi.list(params)).resolves.toBe(result);
    expect(mocks.toQuery).toHaveBeenCalledWith(params);
    expect(mocks.request).toHaveBeenCalledWith('/api/users?page=2&limit=20&search=caja&role=CASHIER&isActive=false');
  });

  it('envía la creación como POST con su payload', async () => {
    const payload = { fullName: 'Ana Gómez', email: 'ana@example.test', password: 'Clave segura! 2026', role: 'CASHIER' as const };
    const result = { id: 'u3' };
    mocks.request.mockResolvedValue(result);

    await expect(usersApi.create(payload)).resolves.toBe(result);
    expect(mocks.request).toHaveBeenCalledWith('/api/users', { method: 'POST', body: payload });
  });

  it('envía cambios parciales como PATCH al usuario', async () => {
    const payload = { role: 'ADMIN' as const, isActive: false };
    const result = { id: 'u2' };
    mocks.request.mockResolvedValue(result);

    await expect(usersApi.update('u2', payload)).resolves.toBe(result);
    expect(mocks.request).toHaveBeenCalledWith('/api/users/u2', { method: 'PATCH', body: payload });
  });

  it('envía el restablecimiento como PATCH con newPassword', async () => {
    mocks.request.mockResolvedValue(undefined);

    await expect(usersApi.resetPassword('u2', 'Clave segura! 2026')).resolves.toBeUndefined();
    expect(mocks.request).toHaveBeenCalledWith('/api/users/u2/password', {
      method: 'PATCH', body: { newPassword: 'Clave segura! 2026' },
    });
  });

  it('envía la desactivación como DELETE', async () => {
    mocks.request.mockResolvedValue(undefined);

    await expect(usersApi.deactivate('u2')).resolves.toBeUndefined();
    expect(mocks.request).toHaveBeenCalledWith('/api/users/u2', { method: 'DELETE' });
  });
});
