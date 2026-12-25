import type { AuthUser } from '../../shared/types';

export type AppRoute = 'dashboard' | 'products' | 'sales' | 'users' | 'catalog' | 'profile';

export type NavigationItem = {
  id: AppRoute;
  label: string;
  icon: string;
  adminOnly?: boolean;
  devOnly?: boolean;
};

export const NAVIGATION: NavigationItem[] = [
  { id: 'dashboard', label: 'Resumen', icon: '◈' },
  { id: 'products', label: 'Productos', icon: '▤' },
  { id: 'sales', label: 'Ventas', icon: '⇄' },
  { id: 'users', label: 'Usuarios', icon: '☰', adminOnly: true },
  { id: 'catalog', label: 'Catálogo UI', icon: '✧', adminOnly: true, devOnly: true },
  { id: 'profile', label: 'Mi perfil', icon: '◎' },
];

export function readRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const match = NAVIGATION.find((item) => item.id === hash && (!item.devOnly || import.meta.env.DEV));
  return match?.id ?? 'dashboard';
}

export function getRouteForUser(route: AppRoute, user: AuthUser): AppRoute {
  const item = NAVIGATION.find((candidate) => candidate.id === route);
  const allowed =
    item !== undefined &&
    (!item.adminOnly || user.role === 'ADMIN') &&
    (!item.devOnly || import.meta.env.DEV);
  return allowed ? route : 'dashboard';
}

export function getNavigationForUser(user: AuthUser): NavigationItem[] {
  return NAVIGATION.filter(
    (item) => (!item.adminOnly || user.role === 'ADMIN') && (!item.devOnly || import.meta.env.DEV),
  );
}
