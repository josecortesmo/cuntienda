const TOKEN_KEY = 'cuntienda.session.token';
const ACTIVITY_KEY = 'cuntienda.session.lastActivity';
const TOUCH_INTERVAL_MS = 30_000;

export const INACTIVITY_MS = 60 * 60 * 1000;

let token: string | null = null;
let lastTouchWrite = 0;

function now(): number {
  return Date.now();
}

export function saveSession(newToken: string): void {
  token = newToken;
  lastTouchWrite = now();
  localStorage.setItem(TOKEN_KEY, newToken);
  localStorage.setItem(ACTIVITY_KEY, String(lastTouchWrite));
}

export function clearSession(): void {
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
  if (!stored) {
    token = null;
    return null;
  }
  if (isIdleExpired()) {
    clearSession();
    return null;
  }
  token = stored;
  return stored;
}

export function touchSession(): void {
  if (!token) return;
  const current = now();
  if (current - lastTouchWrite < TOUCH_INTERVAL_MS) return;
  lastTouchWrite = current;
  localStorage.setItem(ACTIVITY_KEY, String(current));
}
