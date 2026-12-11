import { describe, expect, it, jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';
import { actor } from '../../test/helpers/fixtures';

const contextMock = (request: Record<string, unknown>): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => () => undefined,
    getClass: () => class {},
  }) as unknown as ExecutionContext;

const guardFor = (roles: Role[] | undefined) =>
  new RolesGuard({ getAllAndOverride: jest.fn(() => roles) } as unknown as Reflector);

describe('RolesGuard', () => {
  it('permite rutas sin roles declarados', () => {
    expect(guardFor(undefined).canActivate(contextMock({ user: actor }))).toBe(true);
    expect(guardFor([]).canActivate(contextMock({ user: actor }))).toBe(true);
  });

  it('permite cuando el rol coincide', () => {
    expect(guardFor([Role.ADMIN]).canActivate(contextMock({ user: actor }))).toBe(true);
  });

  it('rechaza cuando falta el usuario', () => {
    expect(() => guardFor([Role.ADMIN]).canActivate(contextMock({}))).toThrow(ForbiddenException);
  });

  it('rechaza cuando el rol no coincide', () => {
    expect(() =>
      guardFor([Role.ADMIN]).canActivate(contextMock({ user: { ...actor, role: Role.CASHIER } })),
    ).toThrow(ForbiddenException);
  });
});
