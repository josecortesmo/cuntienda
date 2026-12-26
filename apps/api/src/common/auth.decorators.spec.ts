import 'reflect-metadata';
import { describe, expect, it } from '@jest/globals';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { CurrentUser, type AuthUser } from './auth.decorators';

type RouteArg = { factory?: (data: unknown, ctx: unknown) => unknown; index: number };

class DummyController {
  handler(@CurrentUser() user: unknown): unknown {
    return user;
  }
}

describe('decorador CurrentUser', () => {
  it('extrae el usuario autenticado de la petición HTTP', () => {
    const metadata = Reflect.getMetadata(ROUTE_ARGS_METADATA, DummyController, 'handler') as Record<string, RouteArg>;
    const arg = metadata[Object.keys(metadata)[0]];
    const request = { user: { id: 'u1', email: 'admin@cuntienda.local', role: 'ADMIN', fullName: 'Admin' } };
    const context = { switchToHttp: () => ({ getRequest: () => request }) };

    const result = arg.factory?.(undefined, context) as AuthUser | undefined;
    expect(result).toEqual(request.user);
  });
});
