import { beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../../common/domain/errors';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import {
  createAudit,
  createTokenIssuer,
  createUserRepo,
  userEntity,
  userSecret,
  type UserRepositoryFake,
} from '../../../test/helpers/fixtures';

describe('AuthService', () => {
  let users: UserRepositoryFake;
  let tokens: ReturnType<typeof createTokenIssuer>;
  let audit: ReturnType<typeof createAudit>;
  let service: AuthService;

  beforeAll(() => {
    process.env.JWT_SECRET = 'x'.repeat(64);
  });

  beforeEach(() => {
    users = createUserRepo();
    tokens = createTokenIssuer();
    audit = createAudit();
    service = new AuthService(users as never, tokens as never, audit as never);
  });

  it('inicia sesion con credenciales validas', async () => {
    users.findByEmail.mockResolvedValueOnce(userSecret({ passwordHash: await argon2.hash('password123') }));

    const result = await service.login({ email: ' Admin@Cuntienda.Local ', password: 'password123' });

    expect(users.findByEmail).toHaveBeenCalledWith('admin@cuntienda.local');
    expect(result.accessToken).toBe('token-de-prueba');
    expect(result.tokenType).toBe('Bearer');
    expect(result.user.email).toBe('admin@cuntienda.local');
    expect(audit.log).toHaveBeenCalledWith(expect.any(String), 'LOGIN', 'USER', expect.any(String));
  });

  it('rechaza un email desconocido', async () => {
    users.findByEmail.mockResolvedValueOnce(null);
    await expect(service.login({ email: 'nadie@cuntienda.local', password: 'password123' })).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('rechaza un usuario inactivo', async () => {
    users.findByEmail.mockResolvedValueOnce(userSecret({ isActive: false }));
    await expect(service.login({ email: 'admin@cuntienda.local', password: 'password123' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('rechaza una contrasena incorrecta', async () => {
    users.findByEmail.mockResolvedValueOnce(userSecret({ passwordHash: await argon2.hash('password123') }));
    await expect(service.login({ email: 'admin@cuntienda.local', password: 'otraclave123' })).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('devuelve el perfil autenticado', async () => {
    users.findById.mockResolvedValueOnce(userEntity());
    const result = await service.me('11111111-1111-4111-8111-111111111111');
    expect(result.email).toBe('admin@cuntienda.local');
  });

  it('responde 404 si el usuario no existe', async () => {
    users.findById.mockResolvedValueOnce(null);
    await expect(service.me('no-existe')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('cambia la contrasena con la actual correcta', async () => {
    users.findSecretById.mockResolvedValueOnce(userSecret({ passwordHash: await argon2.hash('password123') }));

    await service.changePassword('11111111-1111-4111-8111-111111111111', {
      currentPassword: 'password123',
      newPassword: 'nuevaClave123',
    });

    expect(users.update).toHaveBeenCalledTimes(1);
    expect(audit.log).toHaveBeenCalledWith(expect.any(String), 'UPDATE', 'USER', expect.any(String), {
      field: 'password',
    });
  });

  it('rechaza el cambio si la actual no coincide', async () => {
    users.findSecretById.mockResolvedValueOnce(userSecret({ passwordHash: await argon2.hash('password123') }));
    await expect(
      service.changePassword('11111111-1111-4111-8111-111111111111', {
        currentPassword: 'incorrecta123',
        newPassword: 'nuevaClave123',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('rechaza el cambio si el usuario no existe', async () => {
    users.findSecretById.mockResolvedValueOnce(null);
    await expect(
      service.changePassword('no-existe', { currentPassword: 'password123', newPassword: 'nuevaClave123' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
