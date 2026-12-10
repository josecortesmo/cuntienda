import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  resetPassword: vi.fn(),
  deactivate: vi.fn(),
}));

vi.mock('../../shared/api/client', () => ({
  ApiError: class ApiError extends Error {
    status = 0;
  },
  api: {
    users: {
      list: mocks.list,
      create: mocks.create,
      update: mocks.update,
      resetPassword: mocks.resetPassword,
      deactivate: mocks.deactivate,
    },
  },
}));

import { UsersPage } from './UsersPage';
import { ToastProvider } from '../../shared/ui';
import type { AuthUser, UserItem } from '../../shared/types';

const admin: AuthUser = { id: 'u1', email: 'admin@cuntienda.local', fullName: 'Administrador', role: 'ADMIN' };

const adminRow: UserItem = {
  id: 'u1',
  email: 'admin@cuntienda.local',
  fullName: 'Administrador',
  role: 'ADMIN',
  isActive: true,
  createdAt: '2026-12-09T20:00:00.000Z',
  updatedAt: '2026-12-09T20:00:00.000Z',
};

const cashierRow: UserItem = {
  id: 'u2',
  email: 'caja@cuntienda.local',
  fullName: 'Cajera Uno',
  role: 'CASHIER',
  isActive: true,
  createdAt: '2026-12-09T20:00:00.000Z',
  updatedAt: '2026-12-09T20:00:00.000Z',
};

function renderPage(): void {
  render(
    <ToastProvider>
      <UsersPage user={admin} />
    </ToastProvider>,
  );
}

describe('UsersPage', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.create.mockReset();
  });

  it('lista usuarios con rol y estado', async () => {
    mocks.list.mockResolvedValue({
      data: [adminRow, cashierRow],
      meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });

    renderPage();

    expect(await screen.findByText('Cajera Uno')).toBeInTheDocument();
    expect(screen.getByText('caja@cuntienda.local')).toBeInTheDocument();
    expect(screen.getAllByText('Cajero').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Activo').length).toBeGreaterThan(0);
  });

  it('no permite desactivar tu propia cuenta desde la tabla', async () => {
    mocks.list.mockResolvedValue({
      data: [adminRow],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();
    await screen.findByText('admin@cuntienda.local');

    expect(screen.queryByRole('button', { name: /desactivar/i })).not.toBeInTheDocument();
  });

  it('valida correo y contraseña antes de crear', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }));
    await user.click(screen.getByRole('button', { name: /^crear$/i }));

    expect(await screen.findByText('El correo es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
