import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { loadEnvironment } from './environment';

const original = { ...process.env };

const setBase = () => {
  process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
  process.env.JWT_SECRET = 'x'.repeat(32);
  process.env.PORT = '3200';
  process.env.CORS_ORIGIN = 'http://localhost:5180, http://localhost:8100';
  process.env.JWT_EXPIRES_IN = '2h';
};

describe('loadEnvironment', () => {
  beforeEach(() => {
    process.env = { ...original };
  });

  afterEach(() => {
    process.env = { ...original };
  });

  it('carga una configuracion valida', () => {
    setBase();

    const environment = loadEnvironment();

    expect(environment.port).toBe(3200);
    expect(environment.jwtExpiresIn).toBe('2h');
    expect(environment.corsOrigins).toEqual(['http://localhost:5180', 'http://localhost:8100']);
  });

  it('usa valores por defecto de puerto y expiracion', () => {
    setBase();
    delete process.env.PORT;
    delete process.env.JWT_EXPIRES_IN;

    const environment = loadEnvironment();

    expect(environment.port).toBe(3000);
    expect(environment.jwtExpiresIn).toBe('1d');
  });

  it('exige DATABASE_URL', () => {
    setBase();
    delete process.env.DATABASE_URL;

    expect(() => loadEnvironment()).toThrow(/DATABASE_URL/);
  });

  it('rechaza una DATABASE_URL que no es PostgreSQL', () => {
    setBase();
    process.env.DATABASE_URL = 'mysql://user:pass@localhost:3306/db';

    expect(() => loadEnvironment()).toThrow(/PostgreSQL/);
  });

  it('exige un JWT_SECRET suficientemente largo', () => {
    setBase();
    process.env.JWT_SECRET = 'corto';

    expect(() => loadEnvironment()).toThrow(/JWT_SECRET/);
  });

  it('rechaza un puerto invalido', () => {
    setBase();
    process.env.PORT = '99999';

    expect(() => loadEnvironment()).toThrow(/PORT/);
  });

  it('usa lista vacia de CORS cuando CORS_ORIGIN no esta definido', () => {
    setBase();
    delete process.env.CORS_ORIGIN;

    expect(loadEnvironment().corsOrigins).toEqual([]);
  });
});
