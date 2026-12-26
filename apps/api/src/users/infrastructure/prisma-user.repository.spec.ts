import { beforeEach, describe, expect, it } from '@jest/globals';
import { PrismaUserRepository } from './prisma-user.repository';
import { asPrisma, createPrisma, type PrismaMock } from '../../../test/helpers/fixtures';

const row = (overrides: Record<string, unknown> = {}) => ({
  id: '11111111-1111-4111-8111-111111111111',
  email: 'admin@cuntienda.local',
  passwordHash: 'hash',
  fullName: 'Administrador',
  role: 'ADMIN',
  isActive: true,
  createdById: null,
  updatedById: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  ...overrides,
});

describe('PrismaUserRepository', () => {
  let prisma: PrismaMock;
  let repo: PrismaUserRepository;

  beforeEach(() => {
    prisma = createPrisma();
    repo = new PrismaUserRepository(asPrisma(prisma));
  });

  it('busca por email sin distinguir mayúsculas e incluyendo el hash', async () => {
    prisma.user.findFirst.mockResolvedValueOnce(row({ email: 'Eli11jimenez11@gmail.com' }));
    const user = await repo.findByEmail('  eli11jimenez11@gmail.com ');

    expect(user?.passwordHash).toBe('hash');
    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { email: { equals: 'eli11jimenez11@gmail.com', mode: 'insensitive' } },
    });
  });

  it('devuelve null cuando el email no existe', async () => {
    prisma.user.findFirst.mockResolvedValueOnce(null);
    await expect(repo.findByEmail('nadie@x.co')).resolves.toBeNull();
  });

  it('busca por id sin exponer el hash', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(row());
    const user = await repo.findById(row().id);

    expect(user?.email).toBe('admin@cuntienda.local');
    expect(user).not.toHaveProperty('passwordHash');
  });

  it('busca el secreto por id', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(row());
    const user = await repo.findSecretById(row().id);
    expect(user?.passwordHash).toBe('hash');
  });

  it('indica si el usuario es administrador', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({ role: 'ADMIN' });
    await expect(repo.isAdmin(row().id)).resolves.toBe(true);

    prisma.user.findUnique.mockResolvedValueOnce({ role: 'CASHIER' });
    await expect(repo.isAdmin(row().id)).resolves.toBe(false);
  });

  it('cuenta administradores activos excluyendo el id', async () => {
    prisma.user.count.mockResolvedValueOnce(2);
    await expect(repo.countActiveAdminsExcluding(row().id)).resolves.toBe(2);
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { role: 'ADMIN', isActive: true, id: { not: row().id } },
    });
  });

  it('lista con filtros y paginacion', async () => {
    prisma.user.count.mockResolvedValueOnce(5);
    prisma.user.findMany.mockResolvedValueOnce([row()]);

    const result = await repo.list({ page: 2, limit: 10, search: 'adm', role: 'ADMIN', isActive: true });

    expect(result.total).toBe(5);
    expect(result.data[0].email).toBe('admin@cuntienda.local');
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('lista sin filtros', async () => {
    prisma.user.count.mockResolvedValueOnce(0);
    prisma.user.findMany.mockResolvedValueOnce([]);

    const result = await repo.list({ page: 1, limit: 20 });

    expect(result.data).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('crea un usuario', async () => {
    prisma.user.create.mockResolvedValueOnce(row({ role: 'CASHIER' }));

    const user = await repo.create({
      email: 'nuevo@cuntienda.local',
      passwordHash: 'hash',
      fullName: 'Nuevo',
      role: 'CASHIER',
      createdById: row().id,
    });

    expect(user.role).toBe('CASHIER');
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ role: 'CASHIER' }) }),
    );
  });

  it('crea un usuario con rol por defecto', async () => {
    prisma.user.create.mockResolvedValueOnce(row({ role: 'CASHIER' }));
    await repo.create({ email: 'x@y.co', passwordHash: 'h', fullName: 'X', createdById: row().id });
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ role: 'CASHIER' }) }),
    );
  });

  it('actualiza solo los campos enviados', async () => {
    prisma.user.update.mockResolvedValueOnce(row({ fullName: 'Nuevo Nombre' }));

    const user = await repo.update(row().id, { fullName: 'Nuevo Nombre', updatedById: row().id });

    expect(user.fullName).toBe('Nuevo Nombre');
    expect(prisma.user.update).toHaveBeenCalledTimes(1);
  });

  it('actualiza rol, estado y contrasena', async () => {
    prisma.user.update.mockResolvedValueOnce(row({ role: 'CASHIER', isActive: false }));

    await repo.update(row().id, {
      role: 'CASHIER',
      isActive: false,
      passwordHash: 'nuevo',
      updatedById: row().id,
    });

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ role: 'CASHIER', isActive: false, passwordHash: 'nuevo' }),
      }),
    );
  });

  it('devuelve null si no encuentra el usuario por id', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(repo.findById('no-existe')).resolves.toBeNull();

    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(repo.findSecretById('no-existe')).resolves.toBeNull();
  });
});
