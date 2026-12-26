import { describe, expect, it } from 'vitest';
import type { SaleItem } from '../../../shared/types';
import { countUnits, shortProductName, summarizeSaleProducts } from './summary';

function item(productName: string, quantity = 1): SaleItem {
  return {
    id: productName,
    productId: productName,
    productSku: 'SKU',
    productName,
    quantity,
    unitPrice: '100.00',
    subtotal: '100.00',
  };
}

describe('resumen de productos de una venta', () => {
  it('muestra guion si no hay productos', () => {
    expect(summarizeSaleProducts([])).toBe('—');
  });

  it('acorta nombres largos', () => {
    const short = shortProductName('Converse Chuck Taylor All Star Negro');
    expect(short.length).toBeLessThanOrEqual(20);
    expect(short.endsWith('…')).toBe(true);
  });

  it('muestra hasta dos productos', () => {
    expect(summarizeSaleProducts([item('Nike Air Force 1'), item('Vans Old Skool')])).toBe(
      'Nike Air Force 1, Vans Old Skool',
    );
  });

  it('resume con “+N más” cuando hay más de dos', () => {
    const text = summarizeSaleProducts([
      item('Nike Air Max 90'),
      item('Adidas Samba OG'),
      item('Puma Suede Classic'),
      item('New Balance 574'),
    ]);
    expect(text).toContain('+2 más');
  });

  it('cuenta las unidades totales, no los productos', () => {
    expect(countUnits([item('A', 2), item('B', 3)])).toBe(5);
  });
});
