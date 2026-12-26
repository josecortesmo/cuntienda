import type { AuthUser } from '../../shared/types';
import type { IconName } from '../../shared/ui/icons';

export type AppRoute = 'dashboard' | 'products' | 'sales' | 'users' | 'catalog' | 'profile';

export type NavigationItem = {
  id: AppRoute;
  label: string;
  icon: IconName;
  adminOnly?: boolean;
  devOnly?: boolean;
};

export const NAVIGATION: NavigationItem[] = [
  { id: 'dashboard', label: 'Resumen', icon: 'dashboard' },
  { id: 'products', label: 'Productos', icon: 'products' },
  { id: 'sales', label: 'Ventas', icon: 'sales' },
  { id: 'users', label: 'Usuarios', icon: 'users', adminOnly: true },
  { id: 'catalog', label: 'Catálogo UI', icon: 'catalog', adminOnly: true, devOnly: true },
  { id: 'profile', label: 'Mi perfil', icon: 'profile' },
];

const NAVIGATION_BY_ROUTE = Object.fromEntries(
  NAVIGATION.map((item) => [item.id, item]),
) as Record<AppRoute, NavigationItem>;

export function getNavigationItem(route: AppRoute): NavigationItem {
  return NAVIGATION_BY_ROUTE[route];
}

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
