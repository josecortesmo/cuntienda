import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const START = new Date('2026-12-15T10:00:00Z').getTime();
const MINUTE = 60_000;

async function loadSession() {
  vi.resetModules();
  return import('./session');
}

describe('sesión persistente', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(START);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('restaura la sesión después de recargar', async () => {
    const first = await loadSession();
    first.saveSession('jwt-1');

    const reloaded = await loadSession();
    expect(reloaded.getSessionToken()).toBe('jwt-1');
  });

  it('cierra la sesión al pulsar cerrar', async () => {
    const session = await loadSession();
    session.saveSession('jwt-1');
    session.clearSession();

    const reloaded = await loadSession();
    expect(reloaded.getSessionToken()).toBeNull();
    expect(localStorage.getItem('cuntienda.session.token')).toBeNull();
  });

  it('mantiene la sesión antes de una hora de inactividad', async () => {
    const session = await loadSession();
    session.saveSession('jwt-1');
    vi.setSystemTime(START + 59 * MINUTE);

    const reloaded = await loadSession();
    expect(reloaded.getSessionToken()).toBe('jwt-1');
  });

  it('expira tras más de una hora sin actividad', async () => {
    const session = await loadSession();
    session.saveSession('jwt-1');
    vi.setSystemTime(START + 61 * MINUTE);

    const reloaded = await loadSession();
    expect(reloaded.getSessionToken()).toBeNull();
    expect(localStorage.getItem('cuntienda.session.token')).toBeNull();
  });

  it('expira aunque la sesión ya esté cargada en memoria', async () => {
    const session = await loadSession();
    session.saveSession('jwt-1');
    expect(session.getSessionToken()).toBe('jwt-1');

    vi.setSystemTime(START + 61 * MINUTE);
    expect(session.getSessionToken()).toBeNull();
  });

  it('no reactiva una sesión vencida al detectar actividad', async () => {
    const session = await loadSession();
    session.saveSession('jwt-1');
    vi.setSystemTime(START + 61 * MINUTE);

    expect(session.isIdleExpired()).toBe(true);
    session.touchSession();

    expect(localStorage.getItem('cuntienda.session.token')).toBeNull();
    expect(localStorage.getItem('cuntienda.session.lastActivity')).toBeNull();
    expect(session.getSessionToken()).toBeNull();
  });

  it('la actividad reinicia el contador de inactividad', async () => {
    const session = await loadSession();
    session.saveSession('jwt-1');

    vi.setSystemTime(START + 50 * MINUTE);
    session.touchSession();

    vi.setSystemTime(START + 80 * MINUTE);
    const stillActive = await loadSession();
    expect(stillActive.getSessionToken()).toBe('jwt-1');

    vi.setSystemTime(START + 111 * MINUTE);
    const expired = await loadSession();
    expect(expired.getSessionToken()).toBeNull();
  });

  it.each([null, 'fecha-invalida'])('descarta actividad ausente o corrupta (%s)', async (raw) => {
    const session = await loadSession();
    session.saveSession('jwt-1');
    const key = 'cuntienda.session.lastActivity';
    if (raw === null) localStorage.removeItem(key);
    else localStorage.setItem(key, raw);
    expect(session.getSessionToken()).toBeNull();
    expect(localStorage.getItem('cuntienda.session.token')).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('limita las escrituras sin perder la actividad al cumplir 30 segundos', async () => {
    const session = await loadSession();
    session.saveSession('jwt-1');
    const key = 'cuntienda.session.lastActivity';
    vi.setSystemTime(START + 29_999);
    session.touchSession();
    expect(localStorage.getItem(key)).toBe(String(START));
    vi.setSystemTime(START + 30_000);
    session.touchSession();
    expect(localStorage.getItem(key)).toBe(String(START + 30_000));
  });

  it('una pestaña anterior no adopta, renueva ni elimina la cuenta nueva', async () => {
    const a = await loadSession();
    a.saveSession('jwt-a');
    const b = await loadSession();
    b.saveSession('jwt-b');
    vi.setSystemTime(START + MINUTE);
    expect(a.getSessionToken()).toBeNull();
    a.touchSession();
    a.clearSession();
    expect(localStorage.getItem('cuntienda.session.lastActivity')).toBe(String(START));
    expect(b.getSessionToken()).toBe('jwt-b');
    expect(a.restoreSessionToken()).toBe('jwt-b');
  });
});
