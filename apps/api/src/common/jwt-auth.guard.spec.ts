import { describe, expect, it, jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import type { UserRepository } from '../users/domain/user.repository';
import { RolesGuard } from './roles.guard';
import { JwtAuthGuard } from './jwt-auth.guard';

const contextMock = (request: Record<string, unknown>): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => () => undefined,
    getClass: () => class {},
  }) as unknown as ExecutionContext;

const reflector = (publicRoute: boolean) =>
  ({ getAllAndOverride: jest.fn(() => (publicRoute ? true : undefined)) }) as unknown as Reflector;

const account = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'user@example.test',
  role: 'ADMIN',
  fullName: 'Cuenta local',
  isActive: true,
  createdById: null,
  updatedById: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
};
const userRepository = {
  findById: jest.fn(async () => ({ ...account })),
} as unknown as UserRepository;

describe('JwtAuthGuard', () => {
  it('permite las rutas publicas', async () => {
    const guard = new JwtAuthGuard({} as JwtService, reflector(true), userRepository);
    await expect(guard.canActivate(contextMock({ headers: {} }))).resolves.toBe(true);
  });

  it('rechaza sin cabecera Authorization', async () => {
    const guard = new JwtAuthGuard({} as JwtService, reflector(false), userRepository);
    await expect(guard.canActivate(contextMock({ headers: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un esquema distinto de Bearer', async () => {
    const guard = new JwtAuthGuard({} as JwtService, reflector(false), userRepository);
    await expect(
      guard.canActivate(contextMock({ headers: { authorization: 'Basic abc' } })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('acepta un token valido y carga el usuario', async () => {
    const jwt = { verifyAsync: jest.fn(async () => (account)) } as unknown as JwtService;
    const guard = new JwtAuthGuard(jwt, reflector(false), userRepository);
    const request: Record<string, unknown> = { headers: { authorization: 'Bearer token' } };

    await expect(guard.canActivate(contextMock(request))).resolves.toBe(true);
    expect(request.user).toEqual({
      id: account.id,
      email: account.email,
      role: account.role,
      fullName: account.fullName,
    });
  });

  it('rechaza un token invalido', async () => {
    const jwt = {
      verifyAsync: jest.fn(async () => {
        throw new Error('invalid');
      }),
    } as unknown as JwtService;
    const guard = new JwtAuthGuard(jwt, reflector(false), userRepository);

    await expect(
      guard.canActivate(contextMock({ headers: { authorization: 'Bearer roto' } })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each([undefined, 'id-invalido'])(
    'rechaza identidad incorrecta (%s) antes de consultar',
    async (id) => {
    const jwt = { verifyAsync: async () => ({ id }) } as unknown as JwtService;
    const findById = jest.fn(async () => null);
    const repo = { findById } as unknown as UserRepository;
    const guard = new JwtAuthGuard(jwt, reflector(false), repo);
    const ctx = contextMock({ headers: { authorization: 'Bearer token' } });
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(UnauthorizedException);
      expect(findById).not.toHaveBeenCalled();
    },
  );

  it('RolesGuard deniega permisos de administrador tras el cambio a cajero', async () => {
    const jwt = { verifyAsync: async () => account } as unknown as JwtService;
    const repo = {
      findById: async () => ({ ...account, role: 'CASHIER' as const }),
    } as unknown as UserRepository;
    const ctx = contextMock({ headers: { authorization: 'Bearer token' } });
    const guard = new JwtAuthGuard(jwt, reflector(false), repo);
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    const roles = new RolesGuard({ getAllAndOverride: () => ['ADMIN'] } as unknown as Reflector);
    expect(() => roles.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
