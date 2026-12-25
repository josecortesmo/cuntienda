const TOKEN_KEY = 'cuntienda.session.token';
const ACTIVITY_KEY = 'cuntienda.session.lastActivity';
const TOUCH_INTERVAL_MS = 30_000;

export const INACTIVITY_MS = 60 * 60 * 1000;

let token: string | null | undefined;
let lastTouchWrite = 0;

function now(): number {
  return Date.now();
}

export function saveSession(newToken: string): void {
  token = newToken;
  lastTouchWrite = now();
  localStorage.setItem(ACTIVITY_KEY, String(lastTouchWrite));
  localStorage.setItem(TOKEN_KEY, newToken);
}

// La pestaña solo puede operar con la identidad que está verificando o mostrando.
export function sessionChanged(): boolean {
  return token !== undefined && token !== localStorage.getItem(TOKEN_KEY);
}

export function restoreSessionToken(): string | null {
  token = localStorage.getItem(TOKEN_KEY);
  lastTouchWrite = 0;
  return getSessionToken();
}

export function clearSession(): void {
  if (sessionChanged()) return;
  token = null;
  lastTouchWrite = 0;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ACTIVITY_KEY);
}

export function isIdleExpired(): boolean {
  const raw = localStorage.getItem(ACTIVITY_KEY);
  if (!raw) return true;
  const last = Number(raw);
  if (!Number.isFinite(last)) return true;
  return now() - last > INACTIVITY_MS;
}

export function getSessionToken(): string | null {
  const stored = localStorage.getItem(TOKEN_KEY);
  if (token === undefined) token = stored;
  if (!stored || token !== stored) return null;
  if (isIdleExpired()) {
    clearSession();
    return null;
  }
  return stored;
}

export function touchSession(): void {
  if (!token || !getSessionToken()) return;
  const current = now();
  if (current - lastTouchWrite < TOUCH_INTERVAL_MS) return;
  lastTouchWrite = current;
  localStorage.setItem(ACTIVITY_KEY, String(current));
}
