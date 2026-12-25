import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../shared/api/http';
import { authApi } from '../../features/auth/api';
import { clearSession, getSessionToken, restoreSessionToken, saveSession } from '../../shared/session';
import type { LoginResponse, AuthUser } from '../../shared/types';

type Notify = (kind: 'success' | 'error' | 'info', text: string) => void;

export function useAuthSession(notify: Notify) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [bootKey, setBootKey] = useState(0);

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
        const profile = await authApi.me();
        if (!active || getSessionToken() !== restoringToken) return;
        if (profile.isActive !== true) {
          clearSession();
          setUser(null);
          return;
        }
        setUser(profile);
      } catch (error) {
        if (!active || getSessionToken() !== restoringToken) return;
        if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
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

  const login = useCallback((result: LoginResponse) => {
    saveSession(result.accessToken);
    setUser(result.user);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const retry = useCallback(() => {
    setBooting(true);
    setBootKey((key) => key + 1);
  }, []);

  return { user, booting, bootError, login, logout, retry };
}
