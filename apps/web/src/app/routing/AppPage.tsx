import type { ReactElement } from 'react';
import { CatalogPage } from '../../features/catalog';
import { DashboardPage } from '../../features/dashboard';
import { ProductsPage } from '../../features/products';
import { ProfilePage } from '../../features/profile';
import { SalesPage } from '../../features/sales';
import { UsersPage } from '../../features/users';
import type { AuthUser } from '../../shared/types';
import type { AppRoute } from './routes';

export function AppPage({
  route,
  user,
  onNavigate,
}: {
  route: AppRoute;
  user: AuthUser;
  onNavigate: (route: AppRoute) => void;
}): ReactElement {
  switch (route) {
    case 'dashboard':
      return <DashboardPage user={user} onNavigate={onNavigate} />;
    case 'products':
      return <ProductsPage user={user} />;
    case 'sales':
      return <SalesPage user={user} />;
    case 'users':
      return <UsersPage user={user} />;
    case 'catalog':
      return <CatalogPage />;
    case 'profile':
      return <ProfilePage user={user} />;
    default: {
      const unhandledRoute: never = route;
      return unhandledRoute;
    }
  }
}
