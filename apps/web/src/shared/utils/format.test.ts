import { describe, expect, it } from 'vitest';
import {
  canManageUsers,
  formatCents,
  formatDateTime,
  formatMoney,
  hasEmailShape,
  isAdmin,
  isValidEmail,
  parseAmount,
  parseInteger,
  toCents,
  validateText,
} from './format';
import type { AuthUser } from '../types';

const admin: AuthUser = { id: '1', email: 'a@b.co', fullName: 'Admin', role: 'ADMIN' };
const cashier: AuthUser = { id: '2', email: 'c@b.co', fullName: 'Caja', role: 'CASHIER' };

describe('dinero en centavos', () => {
  it('convierte sin errores de punto flotante', () => {
    expect(toCents('0.29')).toBe(29);
    expect(toCents(12.5)).toBe(1250);
    expect(toCents('24000.00')).toBe(2400000);
  });

  it('suma previsualizaciones exactas (0.10 + 0.20)', () => {
    const total = toCents('0.10') + toCents('0.20');
    expect(total).toBe(30);
    expect(formatCents(total)).toContain('0,30');
  });

  it('formatea COP con separador de miles', () => {
    expect(formatMoney('24000')).toContain('24.000');
    expect(formatMoney('8000.5')).toContain('8.000');
  });
});

describe('validación', () => {
  it('rechaza montos con más de dos decimales', () => {
    expect(parseAmount('10.555')).toBeNull();
    expect(parseAmount('10.55')).toBe(10.55);
    expect(parseAmount('-1')).toBeNull();
  });

  it('exige enteros para stock', () => {
    expect(parseInteger('10')).toBe(10);
    expect(parseInteger('10.5')).toBeNull();
    expect(parseInteger('-2')).toBeNull();
  });

  it('valida longitud de textos', () => {
    expect(validateText('ab', 3, 40)).toContain('al menos 3');
    expect(validateText('Producto válido', 3, 40)).toBeNull();
  });
});

describe('permisos de interfaz', () => {
  it('solo ADMIN gestiona', () => {
    expect(isAdmin(admin)).toBe(true);
    expect(isAdmin(cashier)).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });

  it('solo ADMIN puede gestionar usuarios', () => {
    expect(canManageUsers(admin)).toBe(true);
    expect(canManageUsers(cashier)).toBe(false);
    expect(canManageUsers(null)).toBe(false);
  });
});

describe('correo electrónico', () => {
  it('rechaza textos con espacios, sin @, con varias @ o dominios incompletos', () => {
    expect(hasEmailShape('con espacio@cuntienda.local')).toBe(false);
    expect(hasEmailShape('sin-arroba.local')).toBe(false);
    expect(hasEmailShape('a@b@c.local')).toBe(false);
    expect(hasEmailShape('@cuntienda.local')).toBe(false);
    expect(hasEmailShape('usuario@')).toBe(false);
    expect(hasEmailShape('usuario@.local')).toBe(false);
    expect(hasEmailShape('usuario@cuntienda.')).toBe(false);
  });

  it('acepta un correo con forma válida', () => {
    expect(hasEmailShape('admin@cuntienda.local')).toBe(true);
    expect(isValidEmail('  admin@cuntienda.local  ')).toBe(true);
    expect(isValidEmail('admin@cuntienda')).toBe(false);
  });
});

describe('longitud máxima de textos', () => {
  it('rechaza textos por encima del máximo', () => {
    expect(validateText('a'.repeat(41), 3, 40)).toContain('máximo 40');
  });
});

describe('valores no numéricos y fechas inválidas', () => {
  it('devuelve cero centavos para un monto no numérico', () => {
    expect(toCents('no-es-numero')).toBe(0);
  });

  it('devuelve guion para una fecha inválida', () => {
    expect(formatDateTime('fecha-invalida')).toBe('—');
  });
});
