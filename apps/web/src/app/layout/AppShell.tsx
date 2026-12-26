import { useEffect, useState, type ReactElement } from 'react';
import { BrandMark, Button, Icon } from '../../shared/ui';
import type { AuthUser } from '../../shared/types';
import { AppPage } from '../routing/AppPage';
import { getNavigationForUser, getNavigationItem, getRouteForUser, type AppRoute } from '../routing/routes';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function AppShell({
  user,
  route,
  onNavigate,
  onLogout,
}: {
  user: AuthUser;
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
}): ReactElement {
  const safeRoute = getRouteForUser(route, user);
  const current = getNavigationItem(safeRoute);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') setDrawerOpen(false);
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  function closeDrawer(): void {
    setDrawerOpen(false);
  }

  function navigate(next: AppRoute): void {
    closeDrawer();
    onNavigate(next);
  }

  return (
    <div className="app">
      <header className="mobile-bar">
        <BrandMark />
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          aria-label={drawerOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={drawerOpen}
          aria-controls="app-sidebar"
          onClick={() => setDrawerOpen((open) => !open)}
        >
          <Icon name={drawerOpen ? 'close' : 'menu'} size={22} />
        </button>
      </header>
      {drawerOpen && (
        <div className="drawer-backdrop" aria-hidden="true" onClick={closeDrawer} />
      )}
      <aside id="app-sidebar" className={drawerOpen ? 'sidebar is-open' : 'sidebar'}>
        <div className="sidebar-brand"><BrandMark /></div>
        <nav className="nav" aria-label="Navegación principal">
          {getNavigationForUser(user).map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === safeRoute ? 'nav-item is-active' : 'nav-item'}
              aria-current={item.id === safeRoute ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              <span className="nav-icon"><Icon name={item.icon} /></span>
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
          <Button variant="ghost" size="sm" block onClick={onLogout}>Cerrar sesión</Button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar"><span className="topbar-title">{current.label}</span></header>
        <main className="content" id="main">
          <AppPage route={safeRoute} user={user} onNavigate={onNavigate} />
        </main>
      </div>
    </div>
  );
}
