import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ list: vi.fn(), findOne: vi.fn() }));
vi.mock('../api', () => ({ refundsApi: { list: mocks.list, findOne: mocks.findOne } }));

import { useRefunds } from './useRefunds';
import { ApiError } from '../../../shared/api/http';
import type { RefundDetail, RefundListItem, RefundsList } from '../../../shared/types';

const ROW: RefundListItem = {
  id: 'refund-1', number: 1, code: 'DEV-0001', saleId: 'sale-1', userId: 'cashier-1',
  userName: 'Cajero Uno', voidedByName: 'Admin Uno', total: '21.00', paymentMethod: 'CASH',
  reason: 'Error de registro', createdAt: '2026-12-22T12:00:00.000Z', itemsCount: 1,
};
const DETAIL: RefundDetail = {
  ...ROW, voidedById: 'admin-1', note: null, saleCreatedAt: '2026-12-22T11:00:00.000Z',
  items: [{ id: 'item-1', productId: 'p1', productSku: 'JAM-01', productName: 'Jamón', quantity: 2,
    unitPrice: '10.50', subtotal: '21.00' }],
};
const LIST: RefundsList = {
  data: [ROW], meta: { page: 2, limit: 10, total: 11, totalPages: 2 },
  totals: { count: 11, amount: '231.00' },
};
const BASE = { active: true, isAdmin: true, page: 2, reloadKey: 0 };

describe('useRefunds', () => {
  beforeEach(() => {
    mocks.list.mockReset().mockResolvedValue(LIST);
    mocks.findOne.mockReset().mockResolvedValue(DETAIL);
  });

  it('no consulta devoluciones si la pestaña está inactiva o el usuario no es administrador', () => {
    const { result: inactive } = renderHook(() => useRefunds({ ...BASE, active: false }));
    const { result: cashier } = renderHook(() => useRefunds({ ...BASE, isAdmin: false }));

    expect(inactive.current.loading).toBe(false);
    expect(cashier.current.refunds).toEqual([]);
    expect(mocks.list).not.toHaveBeenCalled();
  });

  it('carga devoluciones y detalles, y conserva totales y paginación', async () => {
    const { result } = renderHook(() => useRefunds(BASE));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mocks.list).toHaveBeenCalledExactlyOnceWith({ page: 2, limit: 10 });
    expect(mocks.findOne).toHaveBeenCalledWith(ROW.id);
    expect(result.current).toMatchObject({
      refunds: [ROW], refundItems: { [ROW.id]: DETAIL.items }, pages: 2,
      totals: { count: 11, amount: '231.00' }, error: null,
    });
  });

  it('mantiene la lista si falla el detalle de una devolución', async () => {
    mocks.findOne.mockRejectedValue(new Error('missing detail'));
    const { result } = renderHook(() => useRefunds(BASE));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.refunds).toEqual([ROW]);
    expect(result.current.refundItems).toEqual({ [ROW.id]: [] });
    expect(result.current.error).toBeNull();
  });

  it.each([
    [new ApiError(503, 'Servicio no disponible'), 'Servicio no disponible'],
    [new Error('offline'), 'No se pudieron cargar las devoluciones'],
  ])('presenta el mensaje esperado si falla la lista', async (failure, message) => {
    mocks.list.mockRejectedValue(failure);
    const { result } = renderHook(() => useRefunds(BASE));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(message);
    expect(result.current.refunds).toEqual([]);
  });

  it('normaliza totalPages igual a cero a una página', async () => {
    mocks.list.mockResolvedValue({ ...LIST, meta: { ...LIST.meta, totalPages: 0 } });
    const { result } = renderHook(() => useRefunds(BASE));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.pages).toBe(1);
  });

  // LCOV-RAMAS-VENTAS-20261224
  it('descarta una lista tardía cuando se desactiva la pestaña de devoluciones', async () => {
    let resolveList!: (value: RefundsList) => void;
    const pending = new Promise<RefundsList>((resolve) => { resolveList = resolve; });
    mocks.list.mockReturnValue(pending);
    const { result, rerender } = renderHook(({ active }: { active: boolean }) =>
      useRefunds({ ...BASE, active }), { initialProps: { active: true } });

    rerender({ active: false });
    await act(async () => {
      resolveList(LIST);
      await pending;
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current).toMatchObject({ refunds: [], refundItems: {}, pages: 1, error: null });
  });

  it('no publica un error tardío al salir de la pestaña de devoluciones', async () => {
    let rejectList!: (reason: Error) => void;
    const pending = new Promise<RefundsList>((_resolve, reject) => { rejectList = reject; });
    mocks.list.mockReturnValue(pending);
    const { result, rerender } = renderHook(({ active }: { active: boolean }) =>
      useRefunds({ ...BASE, active }), { initialProps: { active: true } });

    rerender({ active: false });
    await act(async () => {
      rejectList(new Error('respuesta tardía'));
      await pending.catch(() => undefined);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.error).toBeNull();
    expect(result.current.refunds).toEqual([]);
  });
});
