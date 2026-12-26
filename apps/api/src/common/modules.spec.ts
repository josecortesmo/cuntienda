import 'reflect-metadata';
import { afterEach, describe, expect, it } from '@jest/globals';
import { AuthModule } from '../auth/auth.module';
import { AuthService } from '../auth/application/auth.service';
import { ProductsModule } from '../products/products.module';
import { ProductsService } from '../products/application/products.service';
import { RefundsService } from '../sales/application/refunds.service';
import { SalesModule } from '../sales/sales.module';
import { SalesService } from '../sales/application/sales.service';
import { UsersModule } from '../users/users.module';
import { UsersService } from '../users/application/users.service';

type Provider = { provide?: unknown; useFactory?: (...args: unknown[]) => unknown };
type DynamicImport = { providers?: Provider[] };

function providersOf(target: unknown): Provider[] {
  return (Reflect.getMetadata('providers', target as object) ?? []) as Provider[];
}

describe('fábricas de los módulos Nest', () => {
  it('construye los servicios de ventas y devoluciones', () => {
    const providers = providersOf(SalesModule);
    const salesFactory = providers.find((provider) => provider.provide === SalesService)?.useFactory;
    const refundsFactory = providers.find((provider) => provider.provide === RefundsService)?.useFactory;

    expect(salesFactory?.({} as never, {} as never, {} as never)).toBeInstanceOf(SalesService);
    expect(refundsFactory?.({} as never, {} as never)).toBeInstanceOf(RefundsService);
  });

  it('construye los servicios de productos y usuarios', () => {
    const productsFactory = providersOf(ProductsModule).find((provider) => provider.provide === ProductsService)?.useFactory;
    const usersFactory = providersOf(UsersModule).find((provider) => provider.provide === UsersService)?.useFactory;

    expect(productsFactory?.({} as never, {} as never)).toBeInstanceOf(ProductsService);
    expect(usersFactory?.({} as never, {} as never)).toBeInstanceOf(UsersService);
  });

  it('construye el servicio de autenticación', () => {
    const authFactory = providersOf(AuthModule).find((provider) => provider.provide === AuthService)?.useFactory;
    expect(authFactory?.({} as never, {} as never, {} as never)).toBeInstanceOf(AuthService);
  });

  describe('fábrica de opciones de JWT', () => {
    const originalSecret = process.env.JWT_SECRET;

    afterEach(() => {
      if (originalSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = originalSecret;
    });

    function jwtOptionsFactory(): (() => unknown) | undefined {
      const imports = (Reflect.getMetadata('imports', AuthModule) ?? []) as DynamicImport[];
      for (const item of imports) {
        const factory = (item.providers ?? []).find((provider) => typeof provider.useFactory === 'function');
        if (factory?.useFactory) return factory.useFactory as () => unknown;
      }
      return undefined;
    }

    it('devuelve el secreto cuando JWT_SECRET es válido', () => {
      process.env.JWT_SECRET = 'x'.repeat(32);
      const factory = jwtOptionsFactory();
      expect(factory).toBeDefined();
      expect(factory?.()).toEqual(expect.objectContaining({ secret: 'x'.repeat(32) }));
    });

    it('lanza error cuando JWT_SECRET no está definido', () => {
      delete process.env.JWT_SECRET;
      const factory = jwtOptionsFactory();
      expect(() => factory?.()).toThrow('JWT_SECRET no esta configurado en el entorno.');
    });

    it('lanza error cuando JWT_SECRET es demasiado corto', () => {
      process.env.JWT_SECRET = 'corto';
      const factory = jwtOptionsFactory();
      expect(() => factory?.()).toThrow('JWT_SECRET debe tener al menos 32 caracteres.');
    });
  });
});
