import { describe, expect, it, jest } from '@jest/globals';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from './jwt-auth.guard';

const contextMock = (request: Record<string, unknown>): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => () => undefined,
    getClass: () => class {},
  }) as unknown as ExecutionContext;

const reflector = (publicRoute: boolean) =>
  ({ getAllAndOverride: jest.fn(() => (publicRoute ? true : undefined)) }) as unknown as Reflector;

describe('JwtAuthGuard', () => {
  it('permite las rutas publicas', async () => {
    const guard = new JwtAuthGuard({} as JwtService, reflector(true));
    await expect(guard.canActivate(contextMock({ headers: {} }))).resolves.toBe(true);
  });

  it('rechaza sin cabecera Authorization', async () => {
    const guard = new JwtAuthGuard({} as JwtService, reflector(false));
    await expect(guard.canActivate(contextMock({ headers: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un esquema distinto de Bearer', async () => {
    const guard = new JwtAuthGuard({} as JwtService, reflector(false));
    await expect(
      guard.canActivate(contextMock({ headers: { authorization: 'Basic abc' } })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('acepta un token valido y carga el usuario', async () => {
    const jwt = { verifyAsync: jest.fn(async () => ({ id: 'u1', role: Role.ADMIN })) } as unknown as JwtService;
    const guard = new JwtAuthGuard(jwt, reflector(false));
    const request: Record<string, unknown> = { headers: { authorization: 'Bearer token' } };

    await expect(guard.canActivate(contextMock(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'u1', role: Role.ADMIN });
  });

  it('rechaza un token invalido', async () => {
    const jwt = {
      verifyAsync: jest.fn(async () => {
        throw new Error('invalid');
      }),
    } as unknown as JwtService;
    const guard = new JwtAuthGuard(jwt, reflector(false));

    await expect(
      guard.canActivate(contextMock({ headers: { authorization: 'Bearer roto' } })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
