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
});
