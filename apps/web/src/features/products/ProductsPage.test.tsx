import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  deactivate: vi.fn(),
}));

vi.mock('../../shared/api/client', () => ({
  ApiError: class ApiError extends Error {
    status = 0;
  },
  api: {
    products: {
      list: mocks.list,
      create: mocks.create,
      update: mocks.update,
      deactivate: mocks.deactivate,
    },
  },
}));

import { ProductsPage } from './ProductsPage';
import { ToastProvider } from '../../shared/ui';
import type { AuthUser, Product } from '../../shared/types';

const admin: AuthUser = { id: 'u1', email: 'admin@cuntienda.local', fullName: 'Administrador', role: 'ADMIN' };

const product: Product = {
  id: 'p1',
  sku: 'CAF-500',
  name: 'Café molido 500 g',
  cost: '8000.00',
  price: '12000.00',
  stock: 28,
  minStock: 5,
  isActive: true,
  lowStock: false,
  createdAt: '2026-12-09T20:00:00.000Z',
  updatedAt: '2026-12-09T20:00:00.000Z',
};

function renderPage(): void {
  render(
    <ToastProvider>
      <ProductsPage user={admin} />
    </ToastProvider>,
  );
}

describe('ProductsPage', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.create.mockReset();
    mocks.update.mockReset();
  });

  it('lista productos con precio formateado y estado', async () => {
    mocks.list.mockResolvedValue({
      data: [product],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();

    expect(await screen.findByText('Café molido 500 g')).toBeInTheDocument();
    expect(screen.getByText(/12\.000/)).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('1 producto registrado.')).toBeInTheDocument();
  });

  it('valida el formulario de alta antes de llamar a la API', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo producto/i }));
    await user.click(screen.getByRole('button', { name: /guardar/i }));

    expect(await screen.findByText('El SKU es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('muestra badge de stock bajo', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, stock: 2, lowStock: true }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();
    expect(await screen.findByText('2')).toBeInTheDocument();
  });

  it('muestra stock agotado en 0 con estado de alerta', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, stock: 0, lowStock: true }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();
    expect(await screen.findByText('0 · Agotado')).toBeInTheDocument();
  });

  it('permite reactivar un producto inactivo', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, isActive: false }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.update.mockResolvedValue({ ...product, isActive: true });

    renderPage();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Reactivar' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Reactivar' }));

    expect(mocks.update).toHaveBeenCalledWith('p1', { isActive: true });
  });
});
