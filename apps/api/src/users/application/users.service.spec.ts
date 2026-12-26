import { beforeEach, describe, expect, it } from '@jest/globals';
import { ConflictError, NotFoundError } from '../../common/domain/errors';
import { UsersService } from './users.service';
import { actor, createAudit, createUserRepo, userEntity, type UserRepositoryFake } from '../../../test/helpers/fixtures';

describe('UsersService', () => {
  let users: UserRepositoryFake;
  let service: UsersService;

  beforeEach(() => {
    users = createUserRepo();
    service = new UsersService(users as never, createAudit() as never);
  });

  it('lista usuarios con filtros y paginacion', async () => {
    users.list.mockResolvedValueOnce({ data: [userEntity()], total: 3 });

    const result = await service.list({ page: 2, limit: 1, search: 'adm', role: 'ADMIN', isActive: true });

    expect(result.meta).toEqual({ page: 2, limit: 1, total: 3, totalPages: 3 });
    expect(users.list).toHaveBeenCalledWith({
      page: 2,
      limit: 1,
      search: 'adm',
      role: 'ADMIN',
      isActive: true,
    });
  });

  it('lista sin filtros', async () => {
    users.list.mockResolvedValueOnce({ data: [], total: 0 });
    const result = await service.list({});
    expect(result.data).toEqual([]);
    expect(result.meta.page).toBe(1);
  });

  it('crea un usuario nuevo', async () => {
    users.create.mockResolvedValueOnce(userEntity({ role: 'CASHIER' }));

    const result = await service.create(
      { email: ' Nuevo@Cuntienda.Local ', password: 'password123', fullName: 'Nuevo Usuario' },
      actor.id,
    );

    expect(result.role).toBe('CASHIER');
    expect(users.findByEmail).toHaveBeenCalledWith('nuevo@cuntienda.local');
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'nuevo@cuntienda.local', createdById: actor.id }),
    );
  });

  it('rechaza un email duplicado', async () => {
    users.findByEmail.mockResolvedValueOnce(userEntity());
    await expect(
      service.create({ email: 'admin@cuntienda.local', password: 'password123', fullName: 'Duplicado' }, actor.id),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('busca un usuario existente', async () => {
    users.findById.mockResolvedValueOnce(userEntity());
    const result = await service.findOne(actor.id);
    expect(result.email).toBe('admin@cuntienda.local');
  });

  it('responde 404 si no existe', async () => {
    users.findById.mockResolvedValueOnce(null);
    await expect(service.findOne('no-existe')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('actualiza un usuario', async () => {
    users.findById.mockResolvedValueOnce(userEntity());
    users.update.mockResolvedValueOnce(userEntity({ fullName: 'Nuevo Nombre' }));

    const result = await service.update(actor.id, { fullName: 'Nuevo Nombre' }, actor.id);

    expect(result.fullName).toBe('Nuevo Nombre');
  });

  it('impide dejar la aplicacion sin administradores', async () => {
    users.findById.mockResolvedValueOnce(userEntity());
    users.isAdmin.mockResolvedValueOnce(true);
    users.countActiveAdminsExcluding.mockResolvedValueOnce(0);

    await expect(
      service.update(actor.id, { isActive: false }, '99999999-9999-4999-8999-999999999999'),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('restablece la contrasena de otro usuario', async () => {
    users.findById.mockResolvedValueOnce(userEntity());
    await service.resetPassword(actor.id, { newPassword: 'nuevaClave123' }, '99999999-9999-4999-8999-999999999999');
    expect(users.update).toHaveBeenCalledTimes(1);
  });

  it('no permite desactivarse a si mismo', async () => {
    await expect(service.deactivate(actor.id, actor.id)).rejects.toBeInstanceOf(ConflictError);
  });

  it('desactiva un usuario que no es administrador', async () => {
    users.findById.mockResolvedValueOnce(userEntity({ role: 'CASHIER' }));
    users.isAdmin.mockResolvedValueOnce(false);

    await service.deactivate(actor.id, '99999999-9999-4999-8999-999999999999');

    expect(users.update).toHaveBeenCalledWith(actor.id, expect.objectContaining({ isActive: false }));
  });

  it('desactiva un administrador cuando queda otro activo', async () => {
    users.findById.mockResolvedValueOnce(userEntity());
    users.isAdmin.mockResolvedValueOnce(true);
    users.countActiveAdminsExcluding.mockResolvedValueOnce(1);
    users.update.mockResolvedValueOnce(userEntity({ isActive: false }));

    await service.deactivate(actor.id, '99999999-9999-4999-8999-999999999999');

    expect(users.update).toHaveBeenCalledWith(actor.id, expect.objectContaining({ isActive: false }));
  });
});
