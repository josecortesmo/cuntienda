import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { api } from './client';
import {
  clearSession,
  getSessionToken,
  saveSession,
} from '../shared/session';

const fetchMock = vi.fn<typeof fetch>();
const unauthorized = vi.fn();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

describe('Cliente HTTP - autenticacion y seguridad', () => {
  beforeEach(() => {
    clearSession();
    fetchMock.mockReset();
    unauthorized.mockClear();

    vi.stubGlobal('fetch', fetchMock);

    window.addEventListener(
      'cuntienda:unauthorized',
      unauthorized,
    );
  });

  afterEach(() => {
    window.removeEventListener(
      'cuntienda:unauthorized',
      unauthorized,
    );

    clearSession();
    vi.unstubAllGlobals();
  });

  it('TC-API-01 envia el token en solicitudes protegidas', async () => {
    saveSession('jwt-prueba');

    const profile = {
      id: 'usuario-prueba',
      email: 'usuario@example.test',
      fullName: 'Usuario de prueba',
      role: 'ADMIN',
      isActive: true,
    };

    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, profile),
    );

    await expect(api.auth.me()).resolves.toEqual(profile);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/auth\/me$/),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-prueba',
        }),
      }),
    );

    expect(unauthorized).not.toHaveBeenCalled();
  });

  it('TC-API-02 notifica el rechazo de la sesion vigente', async () => {
    saveSession('jwt-prueba');

    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, { message: 'Sesion expirada' }),
    );

    await expect(api.auth.me()).rejects.toMatchObject({
      status: 401,
    });

    expect(unauthorized).toHaveBeenCalledTimes(1);
  });

  it('TC-API-03 no invalida una nueva sesion por una respuesta anterior', async () => {
    saveSession('jwt-anterior');

    let resolveResponse!: (response: Response) => void;

    fetchMock.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveResponse = resolve;
      }),
    );

    const pending = api.auth.me();

    clearSession();
    saveSession('jwt-nuevo');

    resolveResponse(
      jsonResponse(401, { message: 'Token anterior vencido' }),
    );

    await expect(pending).rejects.toMatchObject({
      status: 401,
    });

    expect(unauthorized).not.toHaveBeenCalled();
    expect(getSessionToken()).toBe('jwt-nuevo');
  });

  it('TC-API-04 no invalida la sesion por un login rechazado', async () => {
    saveSession('jwt-vigente');

    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, { message: 'Credenciales invalidas' }),
    );

    await expect(
      api.auth.login(
        'usuario@example.test',
        'Password123!',
      ),
    ).rejects.toMatchObject({
      status: 401,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/auth\/login$/),
      expect.objectContaining({
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      }),
    );

    expect(unauthorized).not.toHaveBeenCalled();
    expect(getSessionToken()).toBe('jwt-vigente');
  });

  it('TC-API-05 no invalida la sesion por un endpoint publico', async () => {
    saveSession('jwt-vigente');

    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, { message: 'Acceso denegado' }),
    );

    await expect(api.health()).rejects.toMatchObject({
      status: 401,
    });

    expect(unauthorized).not.toHaveBeenCalled();
    expect(getSessionToken()).toBe('jwt-vigente');
  });

  it('TC-API-06 conserva la sesion ante un error de red', async () => {
    saveSession('jwt-vigente');

    fetchMock.mockRejectedValueOnce(
      new TypeError('Sin conexion'),
    );

    await expect(api.auth.me()).rejects.toMatchObject({
      status: 0,
    });

    expect(unauthorized).not.toHaveBeenCalled();
    expect(getSessionToken()).toBe('jwt-vigente');
  });

  it('TC-API-07 no cierra sesion por una contrasena actual incorrecta', async () => {
    saveSession('jwt-vigente');

    fetchMock.mockResolvedValueOnce(
      jsonResponse(403, {
        message: 'Contraseña actual incorrecta',
      }),
    );

    await expect(
      api.auth.changePassword(
        'Incorrecta123!',
        'NuevaClave123!',
      ),
    ).rejects.toMatchObject({
      status: 403,
      message: 'Contraseña actual incorrecta',
    });

    expect(unauthorized).not.toHaveBeenCalled();
    expect(getSessionToken()).toBe('jwt-vigente');
  });

  it('TC-API-08 transmite correctamente el cambio de contrasena', async () => {
    saveSession('jwt-vigente');

    fetchMock.mockResolvedValueOnce(
      new Response(null, { status: 204 }),
    );

    await expect(
      api.auth.changePassword(
        'Actual segura 123!',
        'Nueva segura 123!',
      ),
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/auth\/password$/),
      expect.objectContaining({
        method: 'PATCH',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-vigente',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({
          currentPassword: 'Actual segura 123!',
          newPassword: 'Nueva segura 123!',
        }),
      }),
    );

    expect(unauthorized).not.toHaveBeenCalled();
  });

  it('TC-API-09 no invalida una sesion inexistente', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, { message: 'Sin autorizacion' }),
    );

    await expect(api.auth.me()).rejects.toMatchObject({
      status: 401,
    });

    expect(unauthorized).not.toHaveBeenCalled();
    expect(getSessionToken()).toBeNull();
  });

  it.each([
    { body: '{"message":["Correo inválido","Clave obligatoria"]}', message: 'Correo inválido. Clave obligatoria' },
    { body: 'Servicio en mantenimiento', message: 'Servicio en mantenimiento' },
    { body: '', message: 'Error 400' },
    { body: '   ', message: 'Error 400' },
  ])('TC-API-10 procesa el error HTTP con cuerpo "$body"', async ({ body, message }) => {
    saveSession('jwt-prueba');
    fetchMock.mockResolvedValueOnce(new Response(body, { status: 400 }));
    await expect(api.auth.me()).rejects.toMatchObject({ status: 400, message });
    expect(unauthorized).not.toHaveBeenCalled();
    expect(getSessionToken()).toBe('jwt-prueba');
  });

  it('TC-API-11 cancela una petición lenta sin invalidar la sesión', async () => {
    vi.useFakeTimers();
    try {
      saveSession('jwt-lento');
      fetchMock.mockImplementationOnce((_url, options) => new Promise<Response>((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () => reject(new Error('Cancelada')));
      }));
      const result = expect(api.auth.me()).rejects.toMatchObject({
        status: 0, message: expect.stringContaining('tardó demasiado'),
      });
      await vi.advanceTimersByTimeAsync(15_000);
      await result;
      expect(unauthorized).not.toHaveBeenCalled();
      expect(getSessionToken()).toBe('jwt-lento');
    } finally {
      vi.useRealTimers();
    }
  });

  it('TC-API-12 omite filtros vacíos y conserva false y caracteres especiales', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { data: [] }))
      .mockResolvedValueOnce(jsonResponse(200, { data: [] }));
    await api.users.list({ search: '', role: undefined });
    await api.users.list({ search: 'José & Cía', isActive: false });
    const urls = fetchMock.mock.calls.map(([input]) => new URL(String(input), 'https://app.test'));
    expect(urls[0].pathname).toBe('/api/users');
    expect(urls[0].search).toBe('');
    expect(urls[1].searchParams.get('search')).toBe('José & Cía');
    expect(urls[1].searchParams.get('isActive')).toBe('false');
  });

  it('bloquea una operación pendiente de revalidación antes de enviarla', async () => {
    saveSession('jwt-a');
    localStorage.setItem('cuntienda.session.token', 'jwt-b');
    try {
      await expect(api.auth.changePassword('Actual123!', 'Nueva123!'))
        .rejects.toMatchObject({ status: 0, message: expect.stringContaining('otra pestaña') });
      expect(fetchMock).not.toHaveBeenCalled();
      expect(localStorage.getItem('cuntienda.session.token')).toBe('jwt-b');
    } finally {
      localStorage.setItem('cuntienda.session.token', 'jwt-a');
    }
  });

  it('normaliza el origen público aunque termine en barras', async () => {
    vi.stubEnv('VITE_PUBLIC_API_ORIGIN', 'https://api.cuntienda.test///');
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { status: 'ok' }));
    vi.resetModules();
    try {
      const { request } = await import('../shared/api/http');
      await request('/api/health', { auth: false });
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.cuntienda.test/api/health',
        expect.objectContaining({ method: 'GET' }),
      );
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});
