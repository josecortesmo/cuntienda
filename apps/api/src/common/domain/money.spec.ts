import { describe, expect, it } from '@jest/globals';
import { Money } from './money';

describe('Money', () => {
  it('acepta números y cadenas sin decimales', () => {
    expect(Money.fromDecimal(15).format()).toBe('15.00');
    expect(Money.fromDecimal('15').format()).toBe('15.00');
  });

  it('formatea importes negativos', () => {
    expect(Money.fromDecimal('-15.5').format()).toBe('-15.50');
  });
});
