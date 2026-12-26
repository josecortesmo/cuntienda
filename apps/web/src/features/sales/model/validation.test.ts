import { describe, expect, it } from 'vitest';
import {
  MAX_DISTINCT_PRODUCTS,
  MAX_NOTE_LENGTH,
  MAX_QUANTITY,
  clampQuantity,
  validateSale,
  type SaleLineInput,
} from './validation';

function line(overrides: Partial<SaleLineInput> = {}): SaleLineInput {
  return {
    productId: 'p1',
    productName: 'Café molido 500 g',
    availableStock: 10,
    quantity: 1,
    ...overrides,
  };
}

describe('validateSale', () => {
  it('exige al menos un producto', () => {
    expect(validateSale([], '')).toBe('Agrega al menos un producto a la venta.');
  });

  it('rechaza cantidades no válidas', () => {
    expect(validateSale([line({ quantity: 0 })], '')).toContain('mayor o igual a 1');
    expect(validateSale([line({ quantity: 2.5 })], '')).toContain('mayor o igual a 1');
  });

  it('rechaza cantidad mayor al stock disponible', () => {
    expect(validateSale([line({ quantity: 11, availableStock: 10 })], '')).toContain(
      'Stock insuficiente para Café molido 500 g: disponible 10.',
    );
  });

  it('aplica el máximo de unidades por producto en el límite exacto', () => {
    expect(validateSale([line({ quantity: MAX_QUANTITY + 1, availableStock: MAX_QUANTITY + 1 })], '')).toBe(
      `La cantidad máxima por producto es ${MAX_QUANTITY}.`,
    );
    expect(validateSale([line({ quantity: MAX_QUANTITY, availableStock: MAX_QUANTITY })], '')).toBeNull();
  });

  it('limita los productos distintos por venta', () => {
    const lines = Array.from({ length: MAX_DISTINCT_PRODUCTS + 1 }, (_, index) =>
      line({ productId: `p${index}` }),
    );
    expect(validateSale(lines, '')).toContain(`${MAX_DISTINCT_PRODUCTS} productos distintos`);
  });

  it('limita la nota a 150 caracteres', () => {
    expect(validateSale([line()], 'a'.repeat(MAX_NOTE_LENGTH + 1))).toContain(
      `${MAX_NOTE_LENGTH} caracteres`,
    );
  });

  it('acepta una venta válida', () => {
    expect(validateSale([line({ quantity: 3 })], 'Cliente frecuente')).toBeNull();
  });
});

describe('clampQuantity', () => {
  it('mantiene la cantidad entre 1 y el stock disponible', () => {
    expect(clampQuantity(0, 5)).toBe(1);
    expect(clampQuantity(8, 5)).toBe(5);
    expect(clampQuantity(3, 5)).toBe(3);
    expect(clampQuantity(5000, 5000)).toBe(999);
  });
});
