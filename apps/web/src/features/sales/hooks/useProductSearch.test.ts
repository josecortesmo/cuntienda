import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock('../../products/api', () => ({ productsApi: { list: mocks.list } }));

import { useProductSearch } from './useProductSearch';
import type { Product } from '../../../shared/types';

const PRODUCT: Product = {
  id: 'p1', sku: 'JAM-01', name: 'Jamón', cost: '4.00', price: '10.50',
  stock: 4, minStock: 2, isActive: true, lowStock: false,
  createdAt: '2026-12-01T12:00:00.000Z', updatedAt: '2026-12-01T12:00:00.000Z',
};

describe('useProductSearch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.list.mockReset();
  });

  afterEach(() => vi.useRealTimers());

  it('no busca con la vista inactiva y programa la búsqueda cuando se activa', async () => {
    mocks.list.mockResolvedValue({ data: [PRODUCT] });
    const { result, rerender } = renderHook(({ active }) => useProductSearch('jamón', active), {
      initialProps: { active: false },
    });

    expect(result.current).toEqual({ results: [], searching: false });
    expect(mocks.list).not.toHaveBeenCalled();
    rerender({ active: true });
    expect(mocks.list).not.toHaveBeenCalled();

    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    expect(mocks.list).toHaveBeenCalledExactlyOnceWith({
      search: 'jamón', isActive: true, limit: 12, sortBy: 'name', sortOrder: 'asc',
    });
    expect(result.current.results).toEqual([PRODUCT]);
    expect(result.current.searching).toBe(false);
  });

  it('omite el parámetro de búsqueda vacío y refleja el estado pendiente', async () => {
    let finish!: (value: { data: Product[] }) => void;
    mocks.list.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const { result } = renderHook(() => useProductSearch('   ', true));

    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    expect(result.current.searching).toBe(true);
    expect(mocks.list).toHaveBeenCalledWith({
      search: undefined, isActive: true, limit: 12, sortBy: 'name', sortOrder: 'asc',
    });

    await act(async () => { finish({ data: [PRODUCT] }); });
    expect(result.current).toEqual({ results: [PRODUCT], searching: false });
  });

  it('limpia los resultados cuando falla la búsqueda', async () => {
    mocks.list.mockRejectedValue(new Error('API offline'));
    const { result } = renderHook(() => useProductSearch('jamón', true));

    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    expect(result.current.searching).toBe(false);
    expect(result.current.results).toEqual([]);
  });

  it('ignora el rechazo de una búsqueda anterior después de cambiar el término', async () => {
    let rejectOld!: (reason?: unknown) => void;
    mocks.list
      .mockReturnValueOnce(new Promise((_, reject) => { rejectOld = reject; }))
      .mockResolvedValueOnce({ data: [{ ...PRODUCT, id: 'p2', name: 'Queso' }] });

    const { result, rerender } = renderHook(({ search }) => useProductSearch(search, true), {
      initialProps: { search: 'jamón' },
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    rerender({ search: 'queso' });
    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    expect(result.current.results[0]?.name).toBe('Queso');

    await act(async () => {
      rejectOld(new Error('API offline'));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.results[0]?.name).toBe('Queso');
    expect(result.current.searching).toBe(false);
    expect(mocks.list).toHaveBeenCalledTimes(2);
  });

  it('ignora la respuesta anterior después de cambiar el término de búsqueda', async () => {
    let resolveOld!: (value: { data: Product[] }) => void;
    mocks.list
      .mockReturnValueOnce(new Promise((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce({ data: [{ ...PRODUCT, id: 'p2', name: 'Queso' }] });

    const { result, rerender } = renderHook(({ search }) => useProductSearch(search, true), {
      initialProps: { search: 'jamón' },
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    rerender({ search: 'queso' });
    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    expect(result.current.results[0]?.name).toBe('Queso');

    await act(async () => { resolveOld({ data: [PRODUCT] }); });
    expect(result.current.results[0]?.name).toBe('Queso');
    expect(mocks.list).toHaveBeenCalledTimes(2);
  });
});
