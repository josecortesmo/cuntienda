import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../shared/api/http';
import type { AuthUser, Indicators, Paginated, Product } from '../../../shared/types';

const mocks = vi.hoisted(() => ({
  listProducts: vi.fn(),
  loadIndicators: vi.fn(),
}));

vi.mock('../../products/api', () => ({
  productsApi: { list: mocks.listProducts },
}));

vi.mock('../../sales/api', () => ({
  salesApi: { indicators: mocks.loadIndicators },
}));

import { DashboardPage } from './DashboardPage';

const ADMIN: AuthUser = {
  id: 'admin-prueba',
  email: 'admin@cuntienda.local',
  fullName: 'Ana María Administradora',
  role: 'ADMIN',
};

const CASHIER: AuthUser = {
  id: 'cajero-prueba',
  email: 'cajero@cuntienda.local',
  fullName: 'Carlos Cajero',
  role: 'CASHIER',
};

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'producto-1',
    sku: 'PRD-001',
    name: 'Producto de prueba',
    cost: '10000.00',
    price: '15000.00',
    stock: 8,
    minStock: 5,
    isActive: true,
    lowStock: false,
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    ...overrides,
  };
}

function makeIndicators(overrides: Partial<Indicators> = {}): Indicators {
  return {
    from: '2026-01-01T00:00:00.000Z',
    to: '2026-01-30T23:59:59.999Z',
    salesCount: 2,
    totalAmount: '125000.00',
    costAmount: '70000.00',
    profitAmount: '55000.00',
    marginPercent: 44,
    averageTicket: '62500.00',
    voidedCount: 1,
    voidedAmount: '25000.00',
    topProducts: [
      { productId: 'vendido-1', name: 'Más vendido uno', quantity: 2, amount: '80000.00' },
      { productId: 'vendido-2', name: 'Más vendido dos', quantity: 1, amount: '45000.00' },
    ],
    payments: [
      { method: 'CASH', count: 1, amount: '50000.00' },
      { method: 'CARD', count: 2, amount: '75000.00' },
    ],
    series: Array.from({ length: 16 }, (_, index) => ({
      date: `2026-01-${String(index + 1).padStart(2, '0')}`,
      salesCount: index === 0 ? 1 : 2,
      amount: String(10000 + index * 1000),
      cost: String(6000 + index * 500),
      profit: index === 2 ? '-1000.00' : String(4000 + index * 500),
    })),
    ...overrides,
  };
}

const emptyPage = {
  data: [] as Product[],
  meta: { page: 1, limit: 100, total: 0, totalPages: 1 },
};

function renderDashboard(user: AuthUser = ADMIN, onNavigate = vi.fn()) {
  render(<DashboardPage user={user} onNavigate={onNavigate} />);
  return onNavigate;
}

describe('DashboardPage - resumen e indicadores', () => {
  beforeEach(() => {
    mocks.listProducts.mockReset();
    mocks.loadIndicators.mockReset();
    mocks.listProducts.mockResolvedValue(emptyPage);
    mocks.loadIndicators.mockResolvedValue(
      makeIndicators({ topProducts: [], payments: [], series: [], voidedCount: 0 }),
    );
  });

  it('muestra al administrador los indicadores, inventario, pagos y accesos', async () => {
    const lowStockProducts = Array.from({ length: 6 }, (_, index) =>
      makeProduct({
        id: `stock-${index + 1}`,
        sku: `STK-00${index + 1}`,
        name: `Producto bajo ${index + 1}`,
        cost: '1000.00',
        stock: index === 0 ? 0 : index + 1,
        minStock: 10,
        lowStock: true,
      }),
    );
    const regularProduct = makeProduct({
      id: 'regular',
      sku: 'REG-001',
      name: 'Producto normal',
      cost: '2000.00',
      stock: 10,
      lowStock: false,
    });
    const onNavigate = vi.fn();
    const indicators = makeIndicators();

    mocks.listProducts.mockResolvedValue({
      data: [...lowStockProducts, regularProduct],
      meta: { page: 1, limit: 100, total: 24, totalPages: 1 },
    });
    mocks.loadIndicators.mockResolvedValue(indicators);

    renderDashboard(ADMIN, onNavigate);

    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Ana' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Rango de fechas' })).toBeInTheDocument();
    expect(mocks.listProducts).toHaveBeenCalledWith({ limit: 100, isActive: true });
    expect(mocks.loadIndicators).toHaveBeenCalledWith(
      expect.objectContaining({ groupBy: 'day', topLimit: 5 }),
    );

    const kpis = screen.getByRole('region', { name: 'Indicadores' });
    expect(within(kpis).getByText('Ventas')).toBeInTheDocument();
    expect(within(kpis).getByText('Costo de ventas')).toBeInTheDocument();
    expect(within(kpis).getByText('Ganancia bruta')).toBeInTheDocument();
    expect(within(kpis).getByText('Margen')).toBeInTheDocument();
    expect(within(kpis).getByText('Tickets')).toBeInTheDocument();
    expect(within(kpis).getByText('Ticket promedio')).toBeInTheDocument();
    expect(within(kpis).getByText('Productos')).toBeInTheDocument();
    expect(within(kpis).getByText('Stock bajo')).toBeInTheDocument();
    expect(within(kpis).getByText('Valor inventario')).toBeInTheDocument();

    const stockHeading = screen.getByRole('heading', { name: 'Stock bajo' });
    const stockCard = stockHeading.closest('section');
    expect(stockCard).not.toBeNull();
    expect(within(stockCard as HTMLElement).getByText('Producto bajo 1')).toBeInTheDocument();
    expect(within(stockCard as HTMLElement).getByText('Producto bajo 5')).toBeInTheDocument();
    expect(within(stockCard as HTMLElement).queryByText('Producto bajo 6')).not.toBeInTheDocument();
    expect(within(stockCard as HTMLElement).getByText('0 / 10').closest('span')).toHaveClass('badge-bad');
    expect(within(stockCard as HTMLElement).getByText('2 / 10').closest('span')).toHaveClass('badge-warn');

    expect(screen.getByText('Efectivo')).toBeInTheDocument();
    expect(screen.getByText('Tarjeta')).toBeInTheDocument();
    expect(screen.getByText('1 venta')).toBeInTheDocument();
    expect(screen.getByText('2 ventas')).toBeInTheDocument();
    expect(screen.getByText('Más vendido uno')).toBeInTheDocument();
    expect(screen.getByText('Más vendido dos')).toBeInTheDocument();
    expect(screen.getByText(/Anuladas en el rango:/)).toBeInTheDocument();

    const revenueChart = screen.getByRole('img', { name: 'Ventas por día' });
    expect(revenueChart).toHaveTextContent('01-16');
    expect(revenueChart).not.toHaveTextContent('01-01');
    expect(screen.getByRole('img', { name: 'Ganancia por día' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Nueva venta' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver productos' }));
    const quickActions = screen.getByRole('region', { name: 'Accesos rápidos' });
    fireEvent.click(within(quickActions).getByRole('button', { name: /Productos/ }));
    fireEvent.click(within(quickActions).getByRole('button', { name: /Ventas/ }));
    fireEvent.click(within(quickActions).getByRole('button', { name: /Usuarios/ }));
    expect(onNavigate).toHaveBeenNthCalledWith(1, 'sales');
    expect(onNavigate).toHaveBeenNthCalledWith(2, 'products');
    expect(onNavigate).toHaveBeenNthCalledWith(3, 'products');
    expect(onNavigate).toHaveBeenNthCalledWith(4, 'sales');
    expect(onNavigate).toHaveBeenNthCalledWith(5, 'users');
  });

  it('presenta el estado de carga mientras llegan productos e indicadores', async () => {
    let resolveProducts!: (value: Paginated<Product>) => void;
    let resolveIndicators!: (value: Indicators) => void;

    mocks.listProducts.mockReturnValue(
      new Promise<Paginated<Product>>((resolve) => {
        resolveProducts = resolve;
      }),
    );
    mocks.loadIndicators.mockReturnValue(
      new Promise<Indicators>((resolve) => {
        resolveIndicators = resolve;
      }),
    );

    renderDashboard();

    expect(screen.getAllByText(/Cargando/)).toHaveLength(3);

    await act(async () => {
      resolveProducts(emptyPage);
      resolveIndicators(makeIndicators());
    });

    expect(await screen.findByRole('img', { name: 'Ventas por día' })).toBeInTheDocument();
  });

  it('actualiza los indicadores al elegir un rango y fechas personalizadas', async () => {
    renderDashboard();

    await screen.findByRole('heading', { level: 1, name: 'Hola, Ana' });
    await waitFor(() => expect(mocks.loadIndicators).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: '7 días' }));
    await waitFor(() => expect(mocks.loadIndicators).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByRole('button', { name: '90 días' }));
    await waitFor(() => expect(mocks.loadIndicators).toHaveBeenCalledTimes(3));

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-01-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-01-02' } });
    await waitFor(() => expect(mocks.loadIndicators).toHaveBeenCalledTimes(5));

    expect(mocks.loadIndicators).toHaveBeenLastCalledWith({
      from: new Date('2026-01-01T00:00:00').toISOString(),
      to: new Date('2026-01-02T23:59:59.999').toISOString(),
      groupBy: 'day',
      topLimit: 5,
    });
  });

  it('aplica el rango de 30 días después de otro preset', async () => {
    renderDashboard();

    await screen.findByRole('heading', { level: 1, name: 'Hola, Ana' });
    await waitFor(() => expect(mocks.loadIndicators).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: '7 días' }));
    await waitFor(() => expect(mocks.loadIndicators).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByRole('button', { name: '30 días' }));
    await waitFor(() => expect(mocks.loadIndicators).toHaveBeenCalledTimes(3));
  });

  it('limita al cajero a los accesos de mostrador y omite los indicadores administrativos', async () => {
    mocks.listProducts.mockResolvedValue({
      data: [makeProduct({ id: 'low', name: 'Producto con stock bajo', lowStock: true, stock: 2 })],
      meta: { page: 1, limit: 100, total: 8, totalPages: 1 },
    });
    const onNavigate = vi.fn();

    renderDashboard(CASHIER, onNavigate);

    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Carlos' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Rango de fechas' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Ventas por día' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Usuarios/ })).not.toBeInTheDocument();
    expect(screen.getByText('Accesos rápidos para operar el mostrador.')).toBeInTheDocument();
    expect(screen.queryByText('Producto con stock bajo')).not.toBeInTheDocument();
    expect(mocks.loadIndicators).not.toHaveBeenCalled();
    expect(mocks.listProducts).toHaveBeenCalledWith({ limit: 100, isActive: true });

    fireEvent.click(screen.getByRole('button', { name: 'Nueva venta' }));
    expect(onNavigate).toHaveBeenCalledWith('sales');
  });

  it('muestra estados vacíos cuando no hay inventario ni ventas', async () => {
    mocks.listProducts.mockResolvedValue(emptyPage);
    mocks.loadIndicators.mockResolvedValue(
      makeIndicators({ topProducts: [], payments: [], series: [], salesCount: 0, voidedCount: 0 }),
    );

    renderDashboard();

    expect(await screen.findByRole('heading', { level: 1, name: 'Hola, Ana' })).toBeInTheDocument();
    expect(screen.getAllByText('Sin ventas en el rango')).toHaveLength(2);
    expect(screen.getAllByText('Aún no hay datos')).toHaveLength(2);
    expect(screen.getByText('Todo en orden')).toBeInTheDocument();
    expect(screen.getByText('Ningún producto está por debajo del mínimo.')).toBeInTheDocument();
    expect(screen.queryByText(/Anuladas en el rango:/)).not.toBeInTheDocument();
  });

  it.each([
    [new ApiError(503, 'API no disponible'), 'API no disponible'],
    [new Error('conexión interrumpida'), 'No se pudieron cargar los datos'],
  ])('muestra un mensaje de error seguro para %s', async (error, message) => {
    mocks.listProducts.mockRejectedValueOnce(error);

    renderDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('usa el singular cuando hay un solo ticket en el rango', async () => {
    mocks.loadIndicators.mockResolvedValue(
      makeIndicators({
        salesCount: 1,
        voidedCount: 0,
        payments: [{ method: 'CASH', count: 1, amount: '15000.00' }],
        series: [
          { date: '2026-01-02', salesCount: 1, amount: '15000.00', cost: '10000.00', profit: '5000.00' },
          { date: '2026-01-03', salesCount: 2, amount: '30000.00', cost: '20000.00', profit: '10000.00' },
        ],
      }),
    );

    renderDashboard();

    expect(await screen.findByText(/Total ventas \(1 ticket\)/)).toBeInTheDocument();
    expect(
      screen.getAllByText((_, element) => element?.tagName === 'LI' && (element.textContent ?? '').includes('(1 venta)')),
    ).toHaveLength(2);
    expect(
      screen.getAllByText((_, element) => element?.tagName === 'LI' && (element.textContent ?? '').includes('(2 ventas)')),
    ).toHaveLength(2);
  });

  it('quita los límites de fecha cuando se vacían los campos', async () => {
    renderDashboard();

    await screen.findByRole('heading', { level: 1, name: 'Hola, Ana' });
    const desde = screen.getByLabelText('Desde');
    const hasta = screen.getByLabelText('Hasta');

    fireEvent.change(desde, { target: { value: '' } });
    expect(hasta).not.toHaveAttribute('min');

    fireEvent.change(hasta, { target: { value: '' } });
    expect(desde).not.toHaveAttribute('max');
  });

  it('ignora un fallo de carga si el panel se desmonta antes', async () => {
    let rejectProducts!: (reason?: unknown) => void;
    mocks.listProducts.mockReturnValue(
      new Promise<Paginated<Product>>((_resolve, fail) => {
        rejectProducts = fail;
      }),
    );

    const { unmount } = render(<DashboardPage user={ADMIN} onNavigate={vi.fn()} />);
    await act(async () => {
      await Promise.resolve();
    });
    unmount();

    await act(async () => {
      rejectProducts(new Error('caída'));
      await Promise.resolve();
    });

    expect(mocks.listProducts).toHaveBeenCalledTimes(1);
  });
});
