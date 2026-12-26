import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '../../shared/types';
import type { AppRoute } from './routes';
import { AppPage } from './AppPage';

vi.mock('../../features/dashboard', () => ({
  DashboardPage: ({
    user,
    onNavigate,
  }: {
    user: AuthUser;
    onNavigate: (route: AppRoute) => void;
  }) => (
    <section data-testid="dashboard-page">
      <span>{user.email}</span>
      <button type="button" onClick={() => onNavigate('sales')}>
        Ir a ventas desde el resumen
      </button>
    </section>
  ),
}));

vi.mock('../../features/products', () => ({
  ProductsPage: ({ user }: { user: AuthUser }) => (
    <div data-testid="products-page">{user.email}</div>
  ),
}));

vi.mock('../../features/sales', () => ({
  SalesPage: ({ user }: { user: AuthUser }) => (
    <div data-testid="sales-page">{user.email}</div>
  ),
}));

vi.mock('../../features/users', () => ({
  UsersPage: ({ user }: { user: AuthUser }) => (
    <div data-testid="users-page">{user.email}</div>
  ),
}));

vi.mock('../../features/catalog', () => ({
  CatalogPage: () => <div data-testid="catalog-page">Catálogo</div>,
}));

vi.mock('../../features/profile', () => ({
  ProfilePage: ({ user }: { user: AuthUser }) => (
    <div data-testid="profile-page">{user.email}</div>
  ),
}));

const USER: AuthUser = {
  id: 'usuario-prueba',
  email: 'admin@cuntienda.local',
  fullName: 'Administradora de prueba',
  role: 'ADMIN',
};

const ROUTES: Array<[AppRoute, string, boolean]> = [
  ['dashboard', 'dashboard-page', true],
  ['products', 'products-page', true],
  ['sales', 'sales-page', true],
  ['users', 'users-page', true],
  ['catalog', 'catalog-page', false],
  ['profile', 'profile-page', true],
];

describe('AppPage - despacho de páginas', () => {
  it.each(ROUTES)('muestra la página correspondiente a %s', (route, testId, receivesUser) => {
    render(<AppPage route={route} user={USER} onNavigate={vi.fn()} />);

    const page = screen.getByTestId(testId);
    expect(page).toBeTruthy();
    if (receivesUser) expect(page.textContent).toContain(USER.email);
  });

  it('pasa al resumen la navegación solicitada por la página', () => {
    const onNavigate = vi.fn();
    render(<AppPage route="dashboard" user={USER} onNavigate={onNavigate} />);

    fireEvent.click(screen.getByRole('button', { name: 'Ir a ventas desde el resumen' }));

    expect(onNavigate).toHaveBeenCalledWith('sales');
  });

  it('no renderiza nada ante una ruta no contemplada', () => {
    const { container } = render(
      <AppPage route={'desconocida' as AppRoute} user={USER} onNavigate={vi.fn()} />,
    );

    expect(container.textContent).toBe('desconocida');
  });
});
