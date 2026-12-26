import { describe, expect, it } from 'vitest';
import { PAYMENT_OPTIONS, paymentMethodLabel } from './payment';

describe('métodos de pago', () => {
  it('ofrece los métodos soportados por la API', () => {
    expect(PAYMENT_OPTIONS.map((option) => option.value)).toEqual(['CASH', 'CARD', 'TRANSFER']);
  });

  it('traduce cada método a español', () => {
    expect(paymentMethodLabel('CASH')).toBe('Efectivo');
    expect(paymentMethodLabel('CARD')).toBe('Tarjeta');
    expect(paymentMethodLabel('TRANSFER')).toBe('Transferencia');
  });

  it('devuelve el valor original si el método no está en el catálogo', () => {
    expect(paymentMethodLabel('OTRO' as never)).toBe('OTRO');
  });
});
