import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ userList: vi.fn(), list: vi.fn(), indicators: vi.fn(), findOne: vi.fn() }));
vi.mock('../../users/api', () => ({ usersApi: { list: mocks.userList } }));
vi.mock('../api', () => ({ salesApi: { list: mocks.list, indicators: mocks.indicators, findOne: mocks.findOne } }));

import { useSalesHistory } from './useSalesHistory';
import { ApiError } from '../../../shared/api/http';
import type { Indicators, Sale, SaleListItem, SalesList, UserItem } from '../../../shared/types';

const ROW: SaleListItem = {
  id: 'sale-1', userId: 'cashier-1', userName: 'Cajero Uno', total: '21.00', paymentMethod: 'CASH',
  itemsCount: 2, createdAt: '2026-12-22T12:00:00.000Z', voided: false,
};
const ITEM = {
  id: 'item-1', productId: 'p1', productSku: 'JAM-01', productName: 'Jamón', quantity: 2,
  unitPrice: '10.50', subtotal: '21.00',
};
const DETAIL: Sale = {
  id: ROW.id, userId: ROW.userId, userName: ROW.userName, total: ROW.total, paymentMethod: 'CASH',
  note: null, createdAt: ROW.createdAt, voided: false, refundCode: null, items: [ITEM],
};
const LIST: SalesList = {
  data: [ROW], meta: { page: 2, limit: 10, total: 11, totalPages: 2 },
  totals: { count: 11, amount: '231.00', byPaymentMethod: [{ paymentMethod: 'CASH', count: 11, amount: '231.00' }],
    allPayments: { count: 11, amount: '231.00' } },
};
const STATS: Indicators = {
  from: '2026-12-01T00:00:00.000Z', to: '2026-12-22T23:59:59.999Z', salesCount: 11,
  totalAmount: '231.00', costAmount: '100.00', profitAmount: '131.00', marginPercent: 56.7,
  averageTicket: '21.00', voidedCount: 0, voidedAmount: '0.00', topProducts: [], payments: [], series: [],
};
const SELLER: UserItem = {
  id: 'cashier-1', email: 'caja@example.test', fullName: 'Cajero Uno', role: 'CASHIER', isActive: true,
  createdAt: ROW.createdAt, updatedAt: ROW.createdAt,
};
const BASE = {
  active: true, isAdmin: true, page: 2, search: 'jamón', paymentFilter: 'CARD' as const,
  sellerFilter: 'cashier-1', fromDate: '2026-12-01', toDate: '2026-12-22', reloadKey: 0,
};

describe('useSalesHistory', () => {
  beforeEach(() => {
    mocks.userList.mockReset().mockResolvedValue({ data: [SELLER] });
    mocks.list.mockReset().mockResolvedValue(LIST);
    mocks.indicators.mockReset().mockResolvedValue(STATS);
    mocks.findOne.mockReset().mockResolvedValue(DETAIL);
  });

  it('omite llamadas si la vista no está activa o el usuario no es administrador', () => {
    const { result: inactive } = renderHook(() => useSalesHistory({ ...BASE, active: false }));
    const { result: cashier } = renderHook(() => useSalesHistory({ ...BASE, isAdmin: false }));

    expect(inactive.current.loading).toBe(false);
    expect(cashier.current.sales).toEqual([]);
    expect(mocks.userList).not.toHaveBeenCalled();
    expect(mocks.list).not.toHaveBeenCalled();
  });

  it('carga vendedores, historial, indicadores y detalles de cada venta', async () => {
    const { result } = renderHook(() => useSalesHistory(BASE));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mocks.userList).toHaveBeenCalledWith({ limit: 100 });
    expect(mocks.list).toHaveBeenCalledWith({
      page: 2, limit: 10, search: 'jamón', paymentMethod: 'CARD', userId: 'cashier-1',
      from: new Date('2026-12-01T00:00:00').toISOString(),
      to: new Date('2026-12-22T23:59:59.999').toISOString(),
    });
    expect(mocks.indicators).toHaveBeenCalledWith({ groupBy: 'day', topLimit: 5 });
    expect(mocks.findOne).toHaveBeenCalledWith(ROW.id);
    expect(result.current).toMatchObject({
      sales: [ROW], saleItems: { [ROW.id]: [ITEM] }, total: 11, amount: '231.00',
      pages: 2, indicators: STATS, sellers: [SELLER],
      allPayments: { count: 11, amount: '231.00' }, error: null,
    });
  });

  it('tolera errores al cargar vendedores y detalles individuales', async () => {
    mocks.userList.mockRejectedValue(new Error('users offline'));
    mocks.findOne.mockRejectedValue(new Error('detail missing'));
    const { result } = renderHook(() => useSalesHistory(BASE));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.sellers).toEqual([]);
    expect(result.current.sales).toEqual([ROW]);
    expect(result.current.saleItems).toEqual({ [ROW.id]: [] });
    expect(result.current.error).toBeNull();
  });

  it.each([
    [new ApiError(503, 'Base de datos no disponible'), 'Base de datos no disponible'],
    [new Error('network down'), 'No se pudo cargar el historial'],
  ])('expone el mensaje esperado cuando falla el historial', async (failure, message) => {
    mocks.list.mockRejectedValue(failure);
    const { result } = renderHook(() => useSalesHistory(BASE));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(message);
    expect(result.current.sales).toEqual([]);
  });

  it('usa una página si la API devuelve totalPages igual a cero', async () => {
    mocks.list.mockResolvedValue({ ...LIST, meta: { ...LIST.meta, totalPages: 0 } });
    const { result } = renderHook(() => useSalesHistory(BASE));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.pages).toBe(1);
  });

  // LCOV-RAMAS-VENTAS-20261224
  it('envía valores opcionales vacíos como filtros no aplicados', async () => {
    const noFilters = { ...BASE, search: '', paymentFilter: 'all' as const, sellerFilter: 'all', fromDate: '', toDate: '' };
    const { result } = renderHook(() => useSalesHistory(noFilters));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mocks.list).toHaveBeenCalledWith({
      page: 2, limit: 10, search: undefined, paymentMethod: undefined,
      userId: undefined, from: undefined, to: undefined,
    });
  });

  it('ignora vendedores resueltos tarde después de salir de la pestaña', async () => {
    let resolveUsers!: (value: { data: UserItem[] }) => void;
    const pending = new Promise<{ data: UserItem[] }>((resolve) => { resolveUsers = resolve; });
    mocks.userList.mockReturnValue(pending);
    const { result, rerender } = renderHook(({ active }: { active: boolean }) =>
      useSalesHistory({ ...BASE, active }), { initialProps: { active: true } });
    await waitFor(() => expect(result.current.loading).toBe(false));

    rerender({ active: false });
    await act(async () => {
      resolveUsers({ data: [SELLER] });
      await pending;
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.sellers).toEqual([]);
  });

  it('ignora el error tardío al cargar vendedores después de salir de la pestaña', async () => {
    let rejectUsers!: (reason: Error) => void;
    const pending = new Promise<{ data: UserItem[] }>((_resolve, reject) => { rejectUsers = reject; });
    const { result, rerender } = renderHook(({ active }: { active: boolean }) =>
      useSalesHistory({ ...BASE, active }), { initialProps: { active: true } });
    await waitFor(() => expect(result.current.sellers).toEqual([SELLER]));

    mocks.userList.mockReturnValue(pending);
    rerender({ active: false });
    rerender({ active: true });
    rerender({ active: false });
    await act(async () => {
      rejectUsers(new Error('respuesta tardía'));
      await pending.catch(() => undefined);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.sellers).toEqual([SELLER]);
  });

  it('descarta un historial que termina de cargar después de desactivar la pestaña', async () => {
    let resolveList!: (value: SalesList) => void;
    let resolveStats!: (value: Indicators) => void;
    const pendingList = new Promise<SalesList>((resolve) => { resolveList = resolve; });
    const pendingStats = new Promise<Indicators>((resolve) => { resolveStats = resolve; });
    mocks.list.mockReturnValue(pendingList);
    mocks.indicators.mockReturnValue(pendingStats);
    const { result, rerender } = renderHook(({ active }: { active: boolean }) =>
      useSalesHistory({ ...BASE, active }), { initialProps: { active: true } });

    rerender({ active: false });
    await act(async () => {
      resolveList(LIST);
      resolveStats(STATS);
      await Promise.all([pendingList, pendingStats]);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.sales).toEqual([]);
    expect(result.current.indicators).toBeNull();
  });

  it('no publica un error tardío del historial después de desactivar la pestaña', async () => {
    let rejectList!: (reason: Error) => void;
    const pendingList = new Promise<SalesList>((_resolve, reject) => { rejectList = reject; });
    mocks.list.mockReturnValue(pendingList);
    const { result, rerender } = renderHook(({ active }: { active: boolean }) =>
      useSalesHistory({ ...BASE, active }), { initialProps: { active: true } });

    rerender({ active: false });
    await act(async () => {
      rejectList(new Error('respuesta tardía'));
      await pendingList.catch(() => undefined);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.error).toBeNull();
    expect(result.current.sales).toEqual([]);
  });
});
