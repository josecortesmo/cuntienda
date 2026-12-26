import { describe, expect, it } from '@jest/globals';
import { UsersController } from './users.controller';
import { actor, fn } from '../../test/helpers/fixtures';

describe('UsersController', () => {
  const service = {
    list: fn({}),
    create: fn({}),
    findOne: fn({}),
    update: fn({}),
    resetPassword: fn(undefined),
    deactivate: fn(undefined),
  };
  const controller = new UsersController(service as never);

  it('delega el listado', async () => {
    await controller.list({ page: 1 });
    expect(service.list).toHaveBeenCalledWith({ page: 1 });
  });

  it('delega la creacion con el actor', async () => {
    await controller.create({ email: 'a@b.co', password: 'password123', fullName: 'Nuevo' }, actor);
    expect(service.create).toHaveBeenCalledWith(expect.any(Object), actor.id);
  });

  it('delega la busqueda', async () => {
    await controller.findOne(actor.id);
    expect(service.findOne).toHaveBeenCalledWith(actor.id);
  });

  it('delega la actualizacion', async () => {
    await controller.update(actor.id, { fullName: 'Nombre' }, actor);
    expect(service.update).toHaveBeenCalledWith(actor.id, { fullName: 'Nombre' }, actor.id);
  });

  it('delega el restablecimiento de contrasena', async () => {
    await controller.resetPassword(actor.id, { newPassword: 'nuevaClave123' }, actor);
    expect(service.resetPassword).toHaveBeenCalledWith(actor.id, expect.any(Object), actor.id);
  });

  it('delega la desactivacion', async () => {
    await controller.deactivate(actor.id, actor);
    expect(service.deactivate).toHaveBeenCalledWith(actor.id, actor.id);
  });
});
