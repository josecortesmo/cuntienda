import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '../../shared/types';
import type { AppRoute } from '../routing/routes';
import { AppShell } from './AppShell';

vi.mock('../routing/AppPage', () => ({
  AppPage: ({ route }: { route: AppRoute }) => <div data-testid="shell-page">{route}</div>,
}));

const ADMIN: AuthUser = {
  id: 'admin-prueba',
  email: 'admin@cuntienda.local',
  fullName: 'Ana María Londoño',
  role: 'ADMIN',
};

const CASHIER: AuthUser = {
  id: 'cajero-prueba',
  email: 'cajero@cuntienda.local',
  fullName: '  Carlos   Solís Gómez  ',
  role: 'CASHIER',
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('AppShell - menú, ruta y sesión', () => {
  it('muestra al administrador su navegación, ruta activa e iniciales', () => {
    vi.stubEnv('DEV', true);
    const onNavigate = vi.fn();
    const onLogout = vi.fn();

    render(<AppShell user={ADMIN} route="sales" onNavigate={onNavigate} onLogout={onLogout} />);

    expect(screen.getByRole('button', { name: 'Usuarios' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Catálogo UI' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ventas' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByTestId('shell-page').textContent).toBe('sales');
    expect(screen.getByText('AM')).toBeTruthy();
    expect(screen.getByText(ADMIN.email)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Productos' }));
    expect(onNavigate).toHaveBeenCalledWith('products');

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('redirige al cajero a Resumen y oculta opciones administrativas', () => {
    vi.stubEnv('DEV', true);
    const onNavigate = vi.fn();

    render(<AppShell user={CASHIER} route="users" onNavigate={onNavigate} onLogout={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Usuarios' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Catálogo UI' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Resumen' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByTestId('shell-page').textContent).toBe('dashboard');
    expect(screen.getByText('CS')).toBeTruthy();
    expect(screen.getByText(CASHIER.email)).toBeTruthy();
  });

  it('oculta Catálogo al administrador cuando el entorno no es desarrollo', () => {
    vi.stubEnv('DEV', false);

    render(<AppShell user={ADMIN} route="dashboard" onNavigate={vi.fn()} onLogout={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Catálogo UI' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Usuarios' })).toBeTruthy();
  });

  it('muestra el resumen ante una ruta desconocida', () => {
    vi.stubEnv('DEV', true);

    render(<AppShell user={ADMIN} route={'desconocida' as AppRoute} onNavigate={vi.fn()} onLogout={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Resumen' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByTestId('shell-page').textContent).toBe('dashboard');
  });

  it('abre y cierra el menú lateral con el botón hamburguesa', () => {
    vi.stubEnv('DEV', true);
    render(<AppShell user={ADMIN} route="dashboard" onNavigate={vi.fn()} onLogout={vi.fn()} />);

    const sidebar = document.querySelector('#app-sidebar');
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute('aria-expanded', 'false');
    expect(sidebar).not.toHaveClass('is-open');
    expect(document.querySelector('.drawer-backdrop')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');
    expect(sidebar).toHaveClass('is-open');
    expect(document.querySelector('.drawer-backdrop')).not.toBeNull();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar menú' }));
    expect(sidebar).not.toHaveClass('is-open');
    expect(document.querySelector('.drawer-backdrop')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('cierra el menú lateral con Escape, con el fondo y al navegar', () => {
    vi.stubEnv('DEV', true);
    const onNavigate = vi.fn();
    render(<AppShell user={ADMIN} route="dashboard" onNavigate={onNavigate} onLogout={vi.fn()} />);

    const sidebar = document.querySelector('#app-sidebar') as HTMLElement;
    const openDrawer = () => fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));

    openDrawer();
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(sidebar).toHaveClass('is-open');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(sidebar).not.toHaveClass('is-open');

    openDrawer();
    fireEvent.click(document.querySelector('.drawer-backdrop') as HTMLElement);
    expect(sidebar).not.toHaveClass('is-open');

    openDrawer();
    fireEvent.click(screen.getByRole('button', { name: 'Productos' }));
    expect(onNavigate).toHaveBeenCalledWith('products');
    expect(sidebar).not.toHaveClass('is-open');
  });
});
