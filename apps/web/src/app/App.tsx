import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { LoginPage } from '../features/auth';
import { Alert, BrandMark, Button, ToastProvider, useToast } from '../shared/ui';
import { AppShell } from './layout/AppShell';
import { readRoute, type AppRoute } from './routing/routes';
import { useAuthSession } from './session/useAuthSession';
import { useSessionActivity } from './session/useSessionActivity';
import { useSessionRevision } from './session/useSessionRevision';

function AppInner(): ReactElement {
  const notify = useToast();
  const { user, booting, bootError, login, logout, retry } = useAuthSession(notify);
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

  const onIdleExpired = useCallback(() => {
    logout();
    notify('info', 'Sesión cerrada por inactividad.');
  }, [logout, notify]);
  useSessionActivity(user, onIdleExpired);

  const onLogin = useCallback((result: Parameters<typeof login>[0]) => {
    login(result);
    navigate('dashboard');
  }, [login, navigate]);

  if (booting) {
    return (
      <div className="splash">
        <BrandMark />
        <p className="muted"><span className="spinner" aria-hidden="true" /> Cargando…</p>
      </div>
    );
  }

  if (bootError) {
    return (
      <div className="splash">
        <BrandMark />
        <Alert tone="error">{bootError}</Alert>
        <Button onClick={retry}>Reintentar</Button>
      </div>
    );
  }

  if (!user) return <LoginPage onLogin={onLogin} />;

  return (
    <AppShell
      user={user}
      route={route}
      onNavigate={navigate}
      onLogout={logout}
    />
  );
}

export default function App(): ReactElement {
  const revision = useSessionRevision();
  return <ToastProvider key={revision}><AppInner /></ToastProvider>;
}
