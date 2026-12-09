import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { setSessionToken } from '../shared/api/client';
import {
  BrandMark,
  Button,
  HealthBadge,
  ToastProvider,
  useToast,
} from '../shared/ui';
import { LoginPage } from '../features/auth/LoginPage';
import { CatalogPage } from '../features/catalog/CatalogPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { ProductsPage } from '../features/products/ProductsPage';
import { SalesPage } from '../features/sales/SalesPage';
import { UsersPage } from '../features/users/UsersPage';
import type { AuthUser } from '../shared/types';

type AppRoute = 'dashboard' | 'products' | 'sales' | 'users' | 'catalog';

const NAV: Array<{ id: AppRoute; label: string; icon: string; adminOnly?: boolean; devOnly?: boolean }> = [
  { id: 'dashboard', label: 'Resumen', icon: '◈' },
  { id: 'products', label: 'Productos', icon: '▤' },
  { id: 'sales', label: 'Ventas', icon: '⇄' },
  { id: 'users', label: 'Usuarios', icon: '☰', adminOnly: true },
  { id: 'catalog', label: 'Catálogo UI', icon: '✧', adminOnly: true, devOnly: true },
];

function readRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const match = NAV.find((item) => item.id === hash && (!item.devOnly || import.meta.env.DEV));
  return match ? match.id : 'dashboard';
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function AppInner(): ReactElement {
  const notify = useToast();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [route, setRoute] = useState<AppRoute>(readRoute);

  const navigate = useCallback((next: AppRoute) => {
    window.location.hash = `#/${next}`;
    setRoute(next);
  }, []);

  useEffect(() => {
    function onHashChange(): void {
      setRoute(readRoute());
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    function onUnauthorized(): void {
      setSessionToken(null);
      setUser(null);
      notify('error', 'Sesión expirada. Vuelve a iniciar sesión.');
    }
    window.addEventListener('cuntienda:unauthorized', onUnauthorized);
    return () => window.removeEventListener('cuntienda:unauthorized', onUnauthorized);
  }, [notify]);

  function logout(): void {
    setSessionToken(null);
    setUser(null);
    notify('info', 'Sesión cerrada.');
  }

  if (!user) {
    return (
      <LoginPage
        onLogin={(result) => {
          setSessionToken(result.accessToken);
          setUser(result.user);
          setRoute('dashboard');
          window.location.hash = '#/dashboard';
          notify('success', `Bienvenido, ${result.user.fullName}.`);
        }}
      />
    );
  }

  const isAdmin = user.role === 'ADMIN';
  const requested = NAV.find((item) => item.id === route);
  const allowed =
    requested !== undefined &&
    (!requested.adminOnly || isAdmin) &&
    (!requested.devOnly || import.meta.env.DEV);
  const safeRoute: AppRoute = allowed ? route : 'dashboard';
  const current = NAV.find((item) => item.id === safeRoute) ?? NAV[0];

  const pages: Record<AppRoute, ReactElement> = {
    dashboard: <DashboardPage user={user} onNavigate={navigate} />,
    products: <ProductsPage user={user} />,
    sales: <SalesPage user={user} />,
    users: <UsersPage user={user} />,
    catalog: <CatalogPage />,
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <BrandMark />
        </div>

        <nav className="nav" aria-label="Navegación principal">
          {NAV.filter((item) => (!item.adminOnly || isAdmin) && (!item.devOnly || import.meta.env.DEV)).map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === safeRoute ? 'nav-item is-active' : 'nav-item'}
              aria-current={item.id === safeRoute ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="user-card">
            <span className="avatar" aria-hidden="true">{initials(user.fullName)}</span>
            <div className="user-meta">
              <p className="user-name">{user.fullName}</p>
              <p className="muted small user-email">{user.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" block onClick={logout}>Cerrar sesión</Button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <span className="topbar-title">{current.label}</span>
          <HealthBadge />
        </header>

        <main className="content" id="main">
          {pages[safeRoute]}
        </main>
      </div>
    </div>
  );
}

export default function App(): ReactElement {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}
