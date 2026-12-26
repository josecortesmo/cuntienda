import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import App from './App';
import { ApiError } from '../shared/api/http';
import { api } from '../api/client';
import {
  clearSession,
  getSessionToken,
  INACTIVITY_MS,
  saveSession,
} from '../shared/session';
import type { AuthProfile } from '../shared/types';

vi.mock('../features/dashboard', () => ({
  DashboardPage: () => <div>Dashboard de prueba</div>,
}));

vi.mock('../features/products', () => ({
  ProductsPage: () => <div>Productos de prueba</div>,
}));

vi.mock('../features/sales', () => ({
  SalesPage: () => <div>Ventas de prueba</div>,
}));

vi.mock('../features/users', () => ({
  UsersPage: () => <div>Usuarios de prueba</div>,
}));

vi.mock('../features/catalog', () => ({
  CatalogPage: () => <div>Catalogo de prueba</div>,
}));

const START = new Date('2026-12-17T12:00:00Z').getTime();

const PROFILE: AuthProfile = {
  id: 'usuario-prueba',
  email: 'usuario@example.test',
  fullName: 'Usuario de prueba',
  role: 'ADMIN',
  isActive: true,
};

describe('App - seguridad y restauracion de sesiones', () => {
  beforeEach(() => {
    clearSession();
    window.location.hash = '#/dashboard';
    vi.spyOn(Date, 'now').mockReturnValue(START);
  });

  afterEach(() => {
    cleanup();
    clearSession();
    vi.restoreAllMocks();
  });

  it('TC-APP-01 restaura una sesion de usuario activo', async () => {
    saveSession('jwt-prueba');
    vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);

    render(<App />);

    expect(
      await screen.findByText('Dashboard de prueba'),
    ).toBeInTheDocument();

    expect(getSessionToken()).toBe('jwt-prueba');
  });

  it('TC-APP-02 rechaza la restauracion de un usuario inactivo', async () => {
    saveSession('jwt-prueba');

    vi.spyOn(api.auth, 'me').mockResolvedValue({
      ...PROFILE,
      isActive: false,
    });

    render(<App />);

    expect(
      await screen.findByRole('heading', {
        name: 'Iniciar sesión',
      }),
    ).toBeInTheDocument();

    expect(getSessionToken()).toBeNull();
    expect(
      screen.queryByText('Dashboard de prueba'),
    ).not.toBeInTheDocument();
  });

  it('TC-APP-03 elimina la sesion de un usuario inexistente', async () => {
    saveSession('jwt-prueba');

    vi.spyOn(api.auth, 'me').mockRejectedValue(
      new ApiError(404, 'Usuario no encontrado'),
    );

    render(<App />);

    expect(
      await screen.findByRole('heading', {
        name: 'Iniciar sesión',
      }),
    ).toBeInTheDocument();

    expect(getSessionToken()).toBeNull();
  });

  it('TC-APP-04 cierra la interfaz al detectar actividad tras expirar', async () => {
    saveSession('jwt-prueba');
    vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);

    render(<App />);

    await screen.findByText('Dashboard de prueba');

    vi.mocked(Date.now).mockReturnValue(
      START + INACTIVITY_MS + 60_000,
    );

    fireEvent(window, new Event('pointerdown'));

    expect(
      await screen.findByRole('heading', {
        name: 'Iniciar sesión',
      }),
    ).toBeInTheDocument();

    expect(getSessionToken()).toBeNull();
  });

  it('TC-APP-05 verifica la sesion al recuperar el foco', async () => {
    saveSession('jwt-prueba');
    vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);

    render(<App />);

    await screen.findByText('Dashboard de prueba');

    vi.mocked(Date.now).mockReturnValue(
      START + INACTIVITY_MS + 60_000,
    );

    fireEvent(window, new Event('focus'));

    expect(
      await screen.findByRole('heading', {
        name: 'Iniciar sesión',
      }),
    ).toBeInTheDocument();

    expect(getSessionToken()).toBeNull();
  });

  it('TC-APP-06 no restaura un perfil si la sesion se elimino durante la consulta', async () => {
    saveSession('jwt-prueba');

    let resolveProfile!: (profile: AuthProfile) => void;

    const pending = new Promise<AuthProfile>((resolve) => {
      resolveProfile = resolve;
    });

    vi.spyOn(api.auth, 'me').mockReturnValue(pending);

    render(<App />);

    await act(async () => {
      clearSession();
      resolveProfile(PROFILE);
      await pending;
    });

    expect(
      await screen.findByRole('heading', {
        name: 'Iniciar sesión',
      }),
    ).toBeInTheDocument();

    expect(getSessionToken()).toBeNull();
  });

  it.each([401, 403])(
    'TC-APP-07 rechaza la restauracion ante HTTP %i',
    async (status) => {
      saveSession('jwt-prueba');

      vi.spyOn(api.auth, 'me').mockRejectedValue(
        new ApiError(status, 'Acceso denegado'),
      );

      render(<App />);

      expect(
        await screen.findByRole('heading', {
          name: 'Iniciar sesión',
        }),
      ).toBeInTheDocument();

      expect(getSessionToken()).toBeNull();
      expect(
        screen.queryByText('Dashboard de prueba'),
      ).not.toBeInTheDocument();
    },
  );

  it('TC-APP-08 permite reintentar tras un error de conexion', async () => {
    saveSession('jwt-prueba');

    const me = vi.spyOn(api.auth, 'me')
      .mockRejectedValueOnce(new ApiError(0, 'Sin conexion'))
      .mockResolvedValueOnce(PROFILE);

    render(<App />);

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('No se pudo verificar la sesión');

    expect(getSessionToken()).toBe('jwt-prueba');

    expect(
      screen.queryByText('Dashboard de prueba'),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Reintentar' }),
    );

    expect(
      await screen.findByText('Dashboard de prueba'),
    ).toBeInTheDocument();

    expect(me).toHaveBeenCalledTimes(2);
  });

  it('TC-APP-09 verifica la sesion al cambiar la visibilidad', async () => {
    saveSession('jwt-prueba');
    vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);

    render(<App />);

    await screen.findByText('Dashboard de prueba');

    vi.mocked(Date.now).mockReturnValue(
      START + INACTIVITY_MS + 60_000,
    );

    fireEvent(document, new Event('visibilitychange'));

    expect(
      await screen.findByRole('heading', {
        name: 'Iniciar sesión',
      }),
    ).toBeInTheDocument();

    expect(getSessionToken()).toBeNull();
  });

  it('TC-APP-10 conserva el cierre manual de sesion', async () => {
    saveSession('jwt-prueba');
    vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);

    render(<App />);

    await screen.findByText('Dashboard de prueba');

    fireEvent.click(
      screen.getByRole('button', { name: 'Cerrar sesión' }),
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Iniciar sesión',
      }),
    ).toBeInTheDocument();

    expect(getSessionToken()).toBeNull();
  });

  it.each(['ADMIN', 'CASHIER'] as const)(
    'TC-APP-11 permite acceder al perfil con el rol %s',
    async (role) => {
      saveSession('jwt-prueba');

      vi.spyOn(api.auth, 'me').mockResolvedValue({
        ...PROFILE,
        role,
      });

      render(<App />);

      await screen.findByText('Dashboard de prueba');

      fireEvent.click(
        screen.getByRole('button', { name: 'Mi perfil' }),
      );

      expect(
        await screen.findByRole('heading', {
          name: 'Mi perfil',
        }),
      ).toBeInTheDocument();

      expect(window.location.hash).toBe('#/profile');
      expect(getSessionToken()).toBe('jwt-prueba');
    },
  );

  it('TC-APP-12 inicia sin sesión, guarda el token y abre el resumen', async () => {
    const me = vi.spyOn(api.auth, 'me');
    vi.spyOn(api.auth, 'login').mockResolvedValue({
      user: PROFILE, accessToken: 'jwt-login', tokenType: 'Bearer', expiresIn: 86400,
    });
    window.location.hash = '#/profile';
    render(<App />);
    fireEvent.change(await screen.findByLabelText(/correo/i), { target: { value: PROFILE.email } });
    fireEvent.change(screen.getByLabelText(/^contraseña/i), { target: { value: 'Clave123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await screen.findByText('Dashboard de prueba');
    expect(me).not.toHaveBeenCalled();
    expect(getSessionToken()).toBe('jwt-login');
    expect(window.location.hash).toBe('#/dashboard');
    expect(screen.queryByText(/^Bienvenido,/)).not.toBeInTheDocument();
  });

  it('TC-APP-13 elimina la sesión y avisa al recibir el evento de rechazo', async () => {
    saveSession('jwt-prueba');
    vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);
    render(<App />);
    await screen.findByText('Dashboard de prueba');
    act(() => { window.dispatchEvent(new Event('cuntienda:unauthorized')); });
    await screen.findByRole('button', { name: 'Entrar' });
    expect(screen.getByText('Sesión expirada. Vuelve a iniciar sesión.')).toBeInTheDocument();
    expect(getSessionToken()).toBeNull();
    expect(screen.queryByText('Dashboard de prueba')).not.toBeInTheDocument();
  });

  it.each(['#/users', '#/ruta-inexistente'])(
    'TC-APP-14 muestra el resumen al cajero que abre %s directamente',
    async (route) => {
      window.location.hash = route;
      saveSession('jwt-cajero');
      vi.spyOn(api.auth, 'me').mockResolvedValue({ ...PROFILE, role: 'CASHIER' });
      render(<App />);
      await screen.findByText('Dashboard de prueba');
      expect(screen.queryByText('Usuarios de prueba')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Usuarios' })).not.toBeInTheDocument();
      expect(getSessionToken()).toBe('jwt-cajero');
    },
  );

  it('retira el perfil en segundo plano al cerrar sesión en otra pestaña', async () => {
    saveSession('jwt-a');
    vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);
    render(<App />);
    await screen.findByText('Dashboard de prueba');
    localStorage.removeItem('cuntienda.session.token');
    fireEvent(window, new StorageEvent('storage', { key: 'cuntienda.session.token' }));
    await screen.findByRole('button', { name: 'Entrar' });
    expect(screen.queryByText(PROFILE.email)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Usuarios' })).not.toBeInTheDocument();
  });

  it.each(['storage', 'focus'])('revalida una cuenta distinta al recibir %s', async (event) => {
    saveSession('jwt-a');
    const next = { ...PROFILE, id: 'b', role: 'CASHIER' as const, email: 'b@example.test' };
    const me = vi.spyOn(api.auth, 'me').mockResolvedValueOnce(PROFILE).mockResolvedValue(next);
    render(<App />);
    await screen.findByRole('button', { name: 'Usuarios' });
    localStorage.setItem('cuntienda.session.token', 'jwt-b');
    fireEvent(window, new Event(event));
    await screen.findByText(next.email);
    expect(me).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: 'Usuarios' })).not.toBeInTheDocument();
    expect(getSessionToken()).toBe('jwt-b');
  });

  it('no desmonta el perfil si otra pestaña solo registra actividad', async () => {
    saveSession('jwt-a');
    const me = vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);
    render(<App />);
    await screen.findByText('Dashboard de prueba');
    fireEvent(window, new StorageEvent('storage', { key: 'cuntienda.session.lastActivity' }));
    expect(me).toHaveBeenCalledTimes(1);
    expect(getSessionToken()).toBe('jwt-a');
  });

  it('mantiene la sesión activa al recuperar el foco o registrar actividad', async () => {
    saveSession('jwt-prueba');
    const me = vi.spyOn(api.auth, 'me').mockResolvedValue(PROFILE);
    render(<App />);

    await screen.findByText('Dashboard de prueba');
    fireEvent(window, new Event('focus'));
    fireEvent(window, new Event('pointerdown'));

    expect(screen.getByText('Dashboard de prueba')).toBeInTheDocument();
    expect(me).toHaveBeenCalledTimes(1);
    expect(getSessionToken()).toBe('jwt-prueba');
  });

  it('ignora el fallo de restauración si la interfaz se desmonta antes', async () => {
    saveSession('jwt-prueba');
    let reject!: (reason?: unknown) => void;
    vi.spyOn(api.auth, 'me').mockReturnValue(
      new Promise<AuthProfile>((_resolve, fail) => {
        reject = fail;
      }),
    );

    const { unmount } = render(<App />);
    unmount();

    await act(async () => {
      reject(new ApiError(500, 'Fallo'));
    });

    expect(getSessionToken()).toBe('jwt-prueba');
  });

  it('descarta un fallo de verificación si la sesión cambió durante la consulta', async () => {
    saveSession('jwt-prueba');
    let reject!: (reason?: unknown) => void;
    vi.spyOn(api.auth, 'me').mockReturnValue(
      new Promise<AuthProfile>((_resolve, fail) => {
        reject = fail;
      }),
    );

    render(<App />);

    await act(async () => {
      localStorage.setItem('cuntienda.session.token', 'jwt-otra');
      reject(new ApiError(500, 'Fallo'));
      await Promise.resolve();
    });

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
