import { useEffect } from 'react';
import { getSessionToken, sessionChanged, touchSession } from '../../shared/session';
import type { AuthUser } from '../../shared/types';

export function useSessionActivity(user: AuthUser | null, onIdleExpired: () => void): void {
  useEffect(() => {
    if (!user) return;

    function checkSession(): void {
      if (sessionChanged()) return;
      if (!getSessionToken()) {
        onIdleExpired();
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
  }, [user, onIdleExpired]);
}
