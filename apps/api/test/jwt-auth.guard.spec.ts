import {
  ServiceUnavailableException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { Role } from '@prisma/client';

import type { AuthUser } from '../src/common/auth.decorators';
import { JwtAuthGuard } from '../src/common/jwt-auth.guard';
import { USER_REPOSITORY } from '../src/users/domain/user.repository';

type CurrentUserRecord = AuthUser & {
  isActive: boolean;
};

type MockRequest = {
  headers: {
    authorization?: string;
  };
  user?: AuthUser;
};

const userId = '11111111-1111-4111-8111-111111111111';

const tokenPayload: AuthUser = {
  id: userId,
  email: 'usuario@example.test',
  fullName: 'Usuario de prueba',
  role: Role.ADMIN,
};

const activeUser: CurrentUserRecord = {
  ...tokenPayload,
  isActive: true,
};

function createContext(authorization?: string) {
  const request: MockRequest = {
    headers: { authorization },
  };

  const context = {
    getHandler: () => createContext,
    getClass: () => JwtAuthGuard,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  return { context, request };
}

describe('JwtAuthGuard', () => {
  let moduleRef: TestingModule;
  let guard: JwtAuthGuard;

  const verifyAsync = jest.fn<
    (token: string) => Promise<AuthUser>
  >();

  const getAllAndOverride = jest.fn<() => boolean>();

  const findById = jest.fn<
    (id: string) => Promise<CurrentUserRecord | null>
  >();

  beforeEach(async () => {
    jest.resetAllMocks();

    getAllAndOverride.mockReturnValue(false);
    verifyAsync.mockResolvedValue({ ...tokenPayload });
    findById.mockResolvedValue({ ...activeUser });

    moduleRef = await Test.createTestingModule({
      providers: [
        JwtAuthGuard,
        {
          provide: JwtService,
          useValue: { verifyAsync },
        },
        {
          provide: Reflector,
          useValue: { getAllAndOverride },
        },
        {
          provide: USER_REPOSITORY,
          useValue: { findById },
        },
      ],
    }).compile();

    guard = moduleRef.get(JwtAuthGuard);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('TC-SEC-01 permite una ruta publica sin token', async () => {
    getAllAndOverride.mockReturnValue(true);

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).resolves.toBe(true);

    expect(verifyAsync).not.toHaveBeenCalled();
    expect(findById).not.toHaveBeenCalled();
  });

  it('TC-SEC-02 rechaza una ruta protegida sin token', async () => {
    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(verifyAsync).not.toHaveBeenCalled();
    expect(findById).not.toHaveBeenCalled();
  });

  it('TC-SEC-03 rechaza un esquema de autorizacion incorrecto', async () => {
    const { context } = createContext('Basic token-prueba');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(verifyAsync).not.toHaveBeenCalled();
    expect(findById).not.toHaveBeenCalled();
  });

  it('TC-SEC-04 rechaza un token invalido o expirado', async () => {
    verifyAsync.mockRejectedValue(
      new Error('Token invalido o expirado'),
    );

    const { context } = createContext('Bearer token-prueba');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(verifyAsync).toHaveBeenCalledWith('token-prueba');
    expect(findById).not.toHaveBeenCalled();
  });

  it('TC-SEC-05 permite el acceso a un usuario activo verificado en BD', async () => {
    const { context, request } = createContext(
      'Bearer token-prueba',
    );

    await expect(
      guard.canActivate(context),
    ).resolves.toBe(true);

    expect(findById).toHaveBeenCalledTimes(1);

    expect(findById).toHaveBeenCalledWith(userId);

    expect(request.user).toEqual(tokenPayload);
  });

  it('TC-SEC-06 rechaza el token de un usuario desactivado', async () => {
    findById.mockResolvedValue({
      ...activeUser,
      isActive: false,
    });

    const { context, request } = createContext(
      'Bearer token-prueba',
    );

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(findById).toHaveBeenCalledTimes(1);
    expect(request.user).toBeUndefined();
  });

  it('TC-SEC-07 rechaza el token de un usuario inexistente', async () => {
    findById.mockResolvedValue(null);

    const { context, request } = createContext(
      'Bearer token-prueba',
    );

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(findById).toHaveBeenCalledTimes(1);
    expect(request.user).toBeUndefined();
  });

  it('TC-SEC-08 utiliza el rol vigente y no el rol anterior del token', async () => {
    findById.mockResolvedValue({
      ...activeUser,
      role: Role.CASHIER,
    });

    const { context, request } = createContext(
      'Bearer token-prueba',
    );

    await expect(
      guard.canActivate(context),
    ).resolves.toBe(true);

    expect(findById).toHaveBeenCalledTimes(1);

    expect(request.user).toEqual({
      ...tokenPayload,
      role: Role.CASHIER,
    });
  });

  it('TC-SEC-09 impide el acceso cuando la base de datos no responde', async () => {
    findById.mockRejectedValue(
      new Error('Base de datos indisponible'),
    );

    const { context, request } = createContext(
      'Bearer token-prueba',
    );

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    expect(findById).toHaveBeenCalledTimes(1);
    expect(request.user).toBeUndefined();
  });
});
