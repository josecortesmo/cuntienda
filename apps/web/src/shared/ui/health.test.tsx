import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthBadge } from './health';
import { healthApi } from '../api/healthApi';
import type { Health } from '../types';

vi.mock('../api/healthApi', () => ({ healthApi: vi.fn() }));

const mockedHealthApi = vi.mocked(healthApi);

const OK: Health = { status: 'ok', api: 'up', db: 'up', timestamp: '2026-12-26T00:00:00Z' };

describe('HealthBadge', () => {
  beforeEach(() => {
    mockedHealthApi.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra "Comprobando." mientras carga y luego el estado conectado', async () => {
    let resolve!: (value: Health) => void;
    mockedHealthApi.mockReturnValue(new Promise<Health>((done) => { resolve = done; }));

    render(<HealthBadge />);
    expect(screen.getByText('Comprobando…')).toBeInTheDocument();

    await act(async () => {
      resolve(OK);
    });

    const label = screen.getByText('API y BD conectadas');
    expect(label.closest('.health')).toHaveClass('is-ok');
  });

  it('indica base de datos sin conexión cuando db es down', async () => {
    mockedHealthApi.mockResolvedValueOnce({ ...OK, status: 'degraded', db: 'down' });

    render(<HealthBadge />);

    const label = await screen.findByText('Base de datos sin conexión');
    expect(label.closest('.health')).toHaveClass('is-bad');
  });

  it('indica API sin respuesta cuando falla la petición', async () => {
    mockedHealthApi.mockRejectedValueOnce(new Error('sin red'));

    render(<HealthBadge />);

    const label = await screen.findByText('API sin respuesta');
    expect(label.closest('.health')).toHaveClass('is-bad');
  });

  it('consulta cada 30 segundos y limpia el intervalo al desmontar', async () => {
    vi.useFakeTimers();
    mockedHealthApi.mockResolvedValue(OK);

    const { unmount } = render(<HealthBadge />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockedHealthApi).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(mockedHealthApi).toHaveBeenCalledTimes(2);

    unmount();
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(mockedHealthApi).toHaveBeenCalledTimes(2);
  });

  it('ignora la respuesta si el componente se desmonta antes de recibirla', async () => {
    let resolve!: (value: Health) => void;
    mockedHealthApi.mockReturnValue(new Promise<Health>((done) => { resolve = done; }));

    const { unmount } = render(<HealthBadge />);
    unmount();

    await act(async () => {
      resolve(OK);
    });

    expect(mockedHealthApi).toHaveBeenCalledTimes(1);
  });

  it('ignora el error si el componente se desmonta antes de que falle', async () => {
    let reject!: (error: Error) => void;
    mockedHealthApi.mockReturnValue(new Promise<Health>((_done, fail) => { reject = fail; }));

    const { unmount } = render(<HealthBadge />);
    unmount();

    await act(async () => {
      reject(new Error('sin red'));
    });

    expect(mockedHealthApi).toHaveBeenCalledTimes(1);
  });
});
