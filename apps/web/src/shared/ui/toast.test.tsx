import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from './toast';

function Trigger(): ReactElement {
  const notify = useToast();
  return (
    <button type="button" onClick={() => notify('success', 'Guardado')}>
      Lanzar
    </button>
  );
}

function WithoutProvider(): ReactElement {
  const notify = useToast();
  return (
    <button type="button" onClick={() => notify('info', 'sin proveedor')}>
      Invocar
    </button>
  );
}

describe('ToastProvider', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra el aviso y lo retira después de 4,5 segundos', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Lanzar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Guardado');

    act(() => {
      vi.advanceTimersByTime(4500);
    });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('useToast fuera del proveedor no lanza error', () => {
    render(<WithoutProvider />);
    fireEvent.click(screen.getByRole('button', { name: 'Invocar' }));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
