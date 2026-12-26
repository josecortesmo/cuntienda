import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '../../shared/types';
import { getNavigationForUser, getRouteForUser, readRoute, type AppRoute } from './routes';

const ADMIN: AuthUser = {
  id: 'admin-prueba',
  email: 'admin@cuntienda.local',
  fullName: 'Administradora de prueba',
  role: 'ADMIN',
};

const CASHIER: AuthUser = {
  id: 'cajero-prueba',
  email: 'cajero@cuntienda.local',
  fullName: 'Cajero de prueba',
  role: 'CASHIER',
};

afterEach(() => {
  window.location.hash = '';
  vi.unstubAllEnvs();
});

describe('routes - resolución de rutas y navegación por rol', () => {
  it('usa dashboard cuando no hay una ruta en el hash', () => {
    window.location.hash = '';
    expect(readRoute()).toBe('dashboard');
  });

  it('lee una ruta válida desde el hash', () => {
    window.location.hash = '#/sales';
    expect(readRoute()).toBe('sales');
  });

  it('vuelve a dashboard ante un hash desconocido', () => {
    window.location.hash = '#/no-existe';
    expect(readRoute()).toBe('dashboard');
  });

  it('permite Catálogo en desarrollo y lo oculta en producción', () => {
    window.location.hash = '#/catalog';

    vi.stubEnv('DEV', true);
    expect(readRoute()).toBe('catalog');

    vi.stubEnv('DEV', false);
    expect(readRoute()).toBe('dashboard');
  });

  it('permite la ruta Usuarios al administrador', () => {
    expect(getRouteForUser('users', ADMIN)).toBe('users');
  });

  it('redirige al cajero desde Usuarios', () => {
    expect(getRouteForUser('users', CASHIER)).toBe('dashboard');
  });

  it('permite Catálogo al administrador solo durante desarrollo', () => {
    vi.stubEnv('DEV', true);
    expect(getRouteForUser('catalog', ADMIN)).toBe('catalog');

    vi.stubEnv('DEV', false);
    expect(getRouteForUser('catalog', ADMIN)).toBe('dashboard');
  });

  it('redirige si recibe una ruta fuera del tipo declarado', () => {
    expect(getRouteForUser('no-existe' as AppRoute, ADMIN)).toBe('dashboard');
  });

  it('muestra al administrador las opciones permitidas en desarrollo', () => {
    vi.stubEnv('DEV', true);
    expect(getNavigationForUser(ADMIN).map((item) => item.id)).toEqual([
      'dashboard',
      'products',
      'sales',
      'users',
      'catalog',
      'profile',
    ]);
  });

  it('oculta al cajero las opciones administrativas', () => {
    vi.stubEnv('DEV', true);
    expect(getNavigationForUser(CASHIER).map((item) => item.id)).toEqual([
      'dashboard',
      'products',
      'sales',
      'profile',
    ]);
  });

  it('oculta Catálogo al administrador en producción y conserva Usuarios', () => {
    vi.stubEnv('DEV', false);
    expect(getNavigationForUser(ADMIN).map((item) => item.id)).toEqual([
      'dashboard',
      'products',
      'sales',
      'users',
      'profile',
    ]);
  });
});
