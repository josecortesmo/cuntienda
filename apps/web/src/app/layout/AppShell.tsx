import type { ReactElement } from 'react';
import { BrandMark, Button } from '../../shared/ui';
import type { AuthUser } from '../../shared/types';
import { AppPage } from '../routing/AppPage';
import { getNavigationForUser, getRouteForUser, NAVIGATION, type AppRoute } from '../routing/routes';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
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
  const current = NAVIGATION.find((item) => item.id === safeRoute) ?? NAVIGATION[0];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-brand"><BrandMark /></div>
        <nav className="nav" aria-label="Navegación principal">
          {getNavigationForUser(user).map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === safeRoute ? 'nav-item is-active' : 'nav-item'}
              aria-current={item.id === safeRoute ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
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
