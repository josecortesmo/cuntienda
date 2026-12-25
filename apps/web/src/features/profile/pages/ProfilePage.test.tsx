import {
  act,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { ProfilePage } from './ProfilePage';
import { ApiError } from '../../../shared/api/http';
import { authApi } from '../../auth/api';
import type { AuthUser } from '../../../shared/types';

const USER: AuthUser = {
  id: 'usuario-prueba',
  email: 'usuario@example.test',
  fullName: 'Usuario de prueba',
  role: 'ADMIN',
};

function fill(
  current = 'Actual segura 123!',
  next = 'Nueva frase segura con símbolos! 2026',
  confirmation = next,
): void {
  fireEvent.change(
    screen.getByLabelText(/^Contraseña actual/i),
    { target: { value: current } },
  );

  fireEvent.change(
    screen.getByLabelText(/^Nueva contraseña/i),
    { target: { value: next } },
  );

  fireEvent.change(
    screen.getByLabelText(/^Confirmar nueva contraseña/i),
    { target: { value: confirmation } },
  );
}

function submit(): void {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Cambiar contraseña',
    }),
  );
}

describe('ProfilePage - perfil y seguridad', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['ADMIN', 'Administrador'],
    ['CASHIER', 'Cajero'],
  ] as const)(
    'TC-PER-01 muestra el perfil del rol %s',
    (role, label) => {
      render(<ProfilePage user={{ ...USER, role }} />);

      expect(
        screen.getByRole('heading', { name: 'Mi perfil' }),
      ).toBeInTheDocument();

      expect(screen.getByText(USER.fullName)).toBeInTheDocument();
      expect(screen.getByText(USER.email)).toBeInTheDocument();
      expect(screen.getByText(label)).toBeInTheDocument();
    },
  );

  it('TC-PER-02 exige ingresar la contraseña actual', () => {
    const change = vi.spyOn(authApi, 'changePassword');

    render(<ProfilePage user={USER} />);

    fill('');
    submit();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La contraseña actual es obligatoria.',
    );

    expect(change).not.toHaveBeenCalled();
  });

  it.each([
    ['corta', '1234567'],
  ])(
    'TC-PER-03 rechaza una contraseña nueva %s',
    (_scenario, password) => {
      const change = vi.spyOn(authApi, 'changePassword');

      render(<ProfilePage user={USER} />);

      fill('Actual123!', password);
      submit();

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(change).not.toHaveBeenCalled();
    },
  );

  it('TC-PER-04 permite clave previa de ocho caracteres y una frase nueva con espacios', async () => {
    const change = vi.spyOn(authApi, 'changePassword')
      .mockResolvedValue(undefined);

    render(<ProfilePage user={USER} />);

    fill('Clave123', 'Frase larga con espacios y símbolos! 2026');
    submit();

    expect(
      await screen.findByText('Contraseña actualizada correctamente.'),
    ).toBeInTheDocument();
    expect(change).toHaveBeenCalledExactlyOnceWith(
      'Clave123',
      'Frase larga con espacios y símbolos! 2026',
    );
  });

  it('TC-PER-05 muestra el avance de cada requisito mientras se escribe', () => {
    render(<ProfilePage user={USER} />);

    const newPassword = screen.getByLabelText(/^Nueva contraseña/i);
    expect(screen.getByText(/Longitud: 0\/8; faltan 8 caracteres/)).toBeInTheDocument();

    fireEvent.change(newPassword, { target: { value: '1234567' } });
    expect(screen.getByText(/faltan 1 carácter/)).toBeInTheDocument();

    fireEvent.change(newPassword, { target: { value: 'Clave123' } });
    expect(screen.getByText(/Mayúscula: cumplido\. Carácter especial: falta uno\./)).toBeInTheDocument();

    fireEvent.change(newPassword, { target: { value: 'Clave12!' } });
    expect(screen.getByText(/Longitud: 8\/8; cumplido\. Mayúscula: cumplido\. Carácter especial: cumplido\./)).toBeInTheDocument();
  });

  it('TC-PER-06 exige que las contraseñas coincidan', () => {
    const change = vi.spyOn(authApi, 'changePassword');

    render(<ProfilePage user={USER} />);

    fill(
      'Actual segura 123!',
      'Nueva frase segura 2026!',
      'Otra frase distinta 2026!',
    );
    submit();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Las contraseñas nuevas no coinciden.',
    );

    expect(change).not.toHaveBeenCalled();
  });

  it('TC-PER-07 rechaza reutilizar la contraseña actual', () => {
    const change = vi.spyOn(authApi, 'changePassword');

    render(<ProfilePage user={USER} />);

    fill('Contraseña vigente segura 2026!', 'Contraseña vigente segura 2026!');
    submit();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La nueva contraseña debe ser diferente',
    );

    expect(change).not.toHaveBeenCalled();
  });

  it('TC-PER-08 cambia la contraseña sin alterar credenciales', async () => {
    const change = vi.spyOn(authApi, 'changePassword')
      .mockResolvedValue(undefined);

    render(<ProfilePage user={USER} />);

    fill();
    submit();

    expect(
      await screen.findByText(
        'Contraseña actualizada correctamente.',
      ),
    ).toBeInTheDocument();

    expect(change).toHaveBeenCalledExactlyOnceWith(
      'Actual segura 123!',
      'Nueva frase segura con símbolos! 2026',
    );

    expect(
      screen.getByLabelText(/^Contraseña actual/i),
    ).toHaveValue('');

    expect(
      screen.getByLabelText(/^Nueva contraseña/i),
    ).toHaveValue('');

    expect(
      screen.getByLabelText(/^Confirmar nueva contraseña/i),
    ).toHaveValue('');
  });

  it('TC-PER-09 informa que la contraseña actual es incorrecta', async () => {
    vi.spyOn(authApi, 'changePassword')
      .mockRejectedValue(
        new ApiError(403, 'Contraseña actual incorrecta'),
      );

    render(<ProfilePage user={USER} />);

    fill();
    submit();

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Contraseña actual incorrecta');

    expect(
      screen.queryByText('Contraseña actualizada correctamente.'),
    ).not.toBeInTheDocument();
  });

  it('TC-PER-10 evita solicitudes duplicadas mientras procesa', async () => {
    let finish!: () => void;

    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });

    const change = vi.spyOn(authApi, 'changePassword')
      .mockReturnValue(pending);

    render(<ProfilePage user={USER} />);

    fill();

    const form = screen.getByRole('form', {
      name: 'Cambiar contraseña',
    });

    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(change).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole('button', {
        name: 'Cambiar contraseña',
      }),
    ).toBeDisabled();

    await act(async () => {
      finish();
      await pending;
    });

    expect(
      screen.getByText('Contraseña actualizada correctamente.'),
    ).toBeInTheDocument();
  });

  it('TC-PER-11 informa un error de comunicación', async () => {
    vi.spyOn(authApi, 'changePassword')
      .mockRejectedValue(
        new ApiError(0, 'Sin conexión'),
      );

    render(<ProfilePage user={USER} />);

    fill();
    submit();

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Sin conexión');

    expect(
      screen.getByRole('button', {
        name: 'Cambiar contraseña',
      }),
    ).not.toBeDisabled();
  });

  it('TC-PER-12 oculta detalles internos y permite reintentar el cambio', async () => {
    const change = vi.spyOn(authApi, 'changePassword')
      .mockRejectedValueOnce(new Error('Detalle interno'))
      .mockResolvedValueOnce(undefined);
    render(<ProfilePage user={USER} />);
    fill();
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cambiar la contraseña. Intenta nuevamente.',
    );
    expect(screen.queryByText('Detalle interno')).not.toBeInTheDocument();
    submit();
    await screen.findByText('Contraseña actualizada correctamente.');
    expect(change).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
