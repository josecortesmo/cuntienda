import { LIMITS } from '../../../shared/validation';

export const MAX_DISTINCT_PRODUCTS = 50;
export const MAX_QUANTITY = 999;
export const MAX_NOTE_LENGTH = LIMITS.noteMax;

export type SaleLineInput = {
  productId: string;
  productName: string;
  availableStock: number;
  quantity: number;
};

export function validateSale(lines: SaleLineInput[], note: string): string | null {
  if (lines.length === 0) {
    return 'Agrega al menos un producto a la venta.';
  }

  if (lines.length > MAX_DISTINCT_PRODUCTS) {
    return `Una venta admite máximo ${MAX_DISTINCT_PRODUCTS} productos distintos.`;
  }

  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      return `La cantidad de ${line.productName} debe ser un entero mayor o igual a 1.`;
    }
    if (line.quantity > MAX_QUANTITY) {
      return `La cantidad máxima por producto es ${MAX_QUANTITY}.`;
    }
    if (line.quantity > line.availableStock) {
      return `Stock insuficiente para ${line.productName}: disponible ${line.availableStock}.`;
    }
  }

  if (note.trim().length > MAX_NOTE_LENGTH) {
    return `La nota no puede superar ${MAX_NOTE_LENGTH} caracteres.`;
  }

  return null;
}

export function clampQuantity(quantity: number, availableStock: number): number {
  return Math.max(1, Math.min(MAX_QUANTITY, availableStock, Math.trunc(quantity)));
}
