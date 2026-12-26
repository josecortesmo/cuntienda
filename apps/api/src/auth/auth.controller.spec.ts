import { describe, expect, it } from '@jest/globals';
import { AuthController } from './auth.controller';
import { actor, fn } from '../../test/helpers/fixtures';

describe('AuthController', () => {
  const service = {
    login: fn('token'),
    me: fn({ id: actor.id }),
    changePassword: fn(undefined),
  };
  const controller = new AuthController(service as never);

  it('delega el login', async () => {
    await controller.login({ email: 'a@b.co', password: 'password123' });
    expect(service.login).toHaveBeenCalledWith({ email: 'a@b.co', password: 'password123' });
  });

  it('delega el perfil con el usuario autenticado', async () => {
    await controller.me(actor);
    expect(service.me).toHaveBeenCalledWith(actor.id);
  });

  it('delega el cambio de contrasena', async () => {
    await controller.changePassword(actor, { currentPassword: 'password123', newPassword: 'nuevaClave123' });
    expect(service.changePassword).toHaveBeenCalledWith(actor.id, expect.any(Object));
  });
});
