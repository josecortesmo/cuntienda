import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';
import { ApiError } from '../../../shared/api/http';
import { authApi } from '../api';
import type { LoginResponse } from '../../../shared/types';

const response: LoginResponse = {
  accessToken: 'jwt-prueba',
  tokenType: 'Bearer',
  expiresIn: 86400,
  user: {
    id: 'usuario-prueba',
    email: 'usuario@example.test',
    fullName: 'Usuario de prueba',
    role: 'ADMIN',
  },
};

describe('LoginPage - integridad de credenciales', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['convencional', 'Password123!'],
    ['con espacios internos', 'Password seguro 123!'],
    ['con espacios externos', ' Password123! '],
    ['de más de 72 caracteres', 'Clave123!' + 'a'.repeat(70)],
  ])('transmite una contraseña %s sin modificaciones', async (_case, password) => {
    const login = vi.spyOn(authApi, 'login').mockResolvedValue(response);
    const onLogin = vi.fn();
    render(<LoginPage onLogin={onLogin} />);

    fireEvent.change(screen.getByLabelText(/correo/i), {
      target: { value: 'usuario@example.test' },
    });
    const field = screen.getByLabelText(/^contraseña/i);
    if (password.length > 72) expect(field).not.toHaveAttribute('maxlength');
    fireEvent.change(field, { target: { value: password } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith('usuario@example.test', password);
      expect(onLogin).toHaveBeenCalledWith(response);
    });
    expect(login).toHaveBeenCalledTimes(1);
  });

  it.each([
    { error: new ApiError(401, 'Credenciales incorrectas'), message: 'Credenciales incorrectas' },
    { error: new Error('Detalle interno'), message: 'No se pudo iniciar sesión' },
  ])('muestra "$message" y permite corregir el intento', async ({ error, message }) => {
    const login = vi.spyOn(authApi, 'login').mockRejectedValueOnce(error);
    const onLogin = vi.fn();
    render(<LoginPage onLogin={onLogin} />);
    fireEvent.change(screen.getByLabelText(/correo/i), { target: { value: response.user.email } });
    fireEvent.change(screen.getByLabelText(/^contraseña/i), { target: { value: 'Intento123!' } });
    const button = screen.getByRole('button', { name: 'Entrar' });
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByText('Detalle interno')).not.toBeInTheDocument();
    expect(onLogin).not.toHaveBeenCalled();
    expect(login).toHaveBeenCalledTimes(1);
    expect(button).toBeEnabled();
  });

  it('limpia el aviso tras corregir la clave y autentica una sola vez', async () => {
    const login = vi.spyOn(authApi, 'login')
      .mockRejectedValueOnce(new ApiError(401, 'Acceso rechazado'))
      .mockResolvedValueOnce(response);
    const onLogin = vi.fn();
    render(<LoginPage onLogin={onLogin} />);
    fireEvent.change(screen.getByLabelText(/correo/i), {
      target: { value: 'USUARIO@EXAMPLE.TEST' },
    });
    const password = screen.getByLabelText(/^contraseña/i);
    const button = screen.getByRole('button', { name: 'Entrar' });
    fireEvent.change(password, { target: { value: 'Errada123!' } });
    fireEvent.click(button);
    await screen.findByRole('alert');
    fireEvent.change(password, { target: { value: 'Nueva clave 123!' } });
    fireEvent.click(button);
    await waitFor(() => expect(onLogin).toHaveBeenCalledTimes(1));
    expect(login).toHaveBeenLastCalledWith(response.user.email, 'Nueva clave 123!');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
