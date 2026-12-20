import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { ApiError, api } from '../shared/api/client';
import {
  clearSession,
  getSessionToken,
  restoreSessionToken,
  saveSession,
  sessionChanged,
  touchSession,
} from '../shared/session';
import {
  Alert,
  BrandMark,
  Button,
  ToastProvider,
  useToast,
} from '../shared/ui';
import { LoginPage } from '../features/auth/LoginPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { CatalogPage } from '../features/catalog/CatalogPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { ProductsPage } from '../features/products/ProductsPage';
import { SalesPage } from '../features/sales/SalesPage';
import { UsersPage } from '../features/users/UsersPage';
import type { AuthUser } from '../shared/types';

type AppRoute = 'dashboard' | 'products' | 'sales' | 'users' | 'catalog' | 'profile';

const NAV: Array<{ id: AppRoute; label: string; icon: string; adminOnly?: boolean; devOnly?: boolean }> = [
  { id: 'dashboard', label: 'Resumen', icon: '◈' },
  { id: 'products', label: 'Productos', icon: '▤' },
  { id: 'sales', label: 'Ventas', icon: '⇄' },
  { id: 'users', label: 'Usuarios', icon: '☰', adminOnly: true },
  { id: 'catalog', label: 'Catálogo UI', icon: '✧', adminOnly: true, devOnly: true },
  { id: 'profile', label: 'Mi perfil', icon: '◎' },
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
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [bootKey, setBootKey] = useState(0);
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
    let active = true;

    async function boot(): Promise<void> {
      setBootError(null);
      const restoringToken = restoreSessionToken();

      if (!restoringToken) {
        setBooting(false);
        return;
      }
      try {
        const profile = await api.auth.me();

        if (!active || getSessionToken() !== restoringToken) return;

        if (profile.isActive !== true) {
          clearSession();
          setUser(null);
          return;
        }

        setUser(profile);
      } catch (error) {
        if (!active || getSessionToken() !== restoringToken) return;

        if (
          error instanceof ApiError &&
          [401, 403, 404].includes(error.status)
        ) {
          clearSession();
          setUser(null);
        } else {
          setBootError('No se pudo verificar la sesión. Revisa la conexión con la API.');
        }
      } finally {
        if (active) setBooting(false);
      }
    }

    void boot();
    return () => {
      active = false;
    };
  }, [bootKey]);

  useEffect(() => {
    function onUnauthorized(): void {
      clearSession();
      setUser(null);
      notify('error', 'Sesión expirada. Vuelve a iniciar sesión.');
    }
    window.addEventListener('cuntienda:unauthorized', onUnauthorized);
    return () => window.removeEventListener('cuntienda:unauthorized', onUnauthorized);
  }, [notify]);

  useEffect(() => {
    if (!user) return;

    function checkSession(): void {
      if (sessionChanged()) return;
      if (!getSessionToken()) {
        clearSession();
        setUser(null);
        notify('info', 'Sesión cerrada por inactividad.');
      }
    }

    function onActivity(): void {
      touchSession();
      checkSession();
    }

    const events = ['pointerdown', 'keydown', 'scroll', 'mousemove', 'touchstart'] as const;
    events.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));

    window.addEventListener('focus', checkSession);
    window.addEventListener('pageshow', checkSession);
    document.addEventListener('visibilitychange', checkSession);

    const timer = window.setInterval(checkSession, 30_000);

    return () => {
      events.forEach((event) => window.removeEventListener(event, onActivity));
      window.removeEventListener('focus', checkSession);
      window.removeEventListener('pageshow', checkSession);
      document.removeEventListener('visibilitychange', checkSession);
      window.clearInterval(timer);
    };
  }, [user, notify]);

  function logout(): void {
    clearSession();
    setUser(null);
  }

  function retryBoot(): void {
    setBooting(true);
    setBootKey((key) => key + 1);
  }

  if (booting) {
    return (
      <div className="splash">
        <BrandMark />
        <p className="muted">
          <span className="spinner" aria-hidden="true" /> Cargando…
        </p>
      </div>
    );
  }

  if (bootError) {
    return (
      <div className="splash">
        <BrandMark />
        <Alert tone="error">{bootError}</Alert>
        <Button onClick={retryBoot}>Reintentar</Button>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onLogin={(result) => {
          saveSession(result.accessToken);
          setUser(result.user);
          setRoute('dashboard');
          window.location.hash = '#/dashboard';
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
    profile: <ProfilePage user={user} />,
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
        </header>

        <main className="content" id="main">
          {pages[safeRoute]}
        </main>
      </div>
    </div>
  );
}

export default function App(): ReactElement {
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    function synchronize(): void {
      if (sessionChanged()) setRevision((value) => value + 1);
    }

    // La revisión desmonta el perfil y los formularios antes de verificar /auth/me.
    window.addEventListener('storage', synchronize);
    window.addEventListener('focus', synchronize);
    window.addEventListener('pageshow', synchronize);
    document.addEventListener('visibilitychange', synchronize);
    const timer = window.setInterval(synchronize, 30_000);
    return () => {
      window.removeEventListener('storage', synchronize);
      window.removeEventListener('focus', synchronize);
      window.removeEventListener('pageshow', synchronize);
      document.removeEventListener('visibilitychange', synchronize);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <ToastProvider key={revision}>
      <AppInner />
    </ToastProvider>
  );
}
