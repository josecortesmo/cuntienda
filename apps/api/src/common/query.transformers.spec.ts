import { describe, expect, it } from '@jest/globals';
import { toBoolean } from './query.transformers';

describe('toBoolean', () => {
  it('devuelve undefined para valores vacios', () => {
    expect(toBoolean({ value: undefined } as never)).toBeUndefined();
    expect(toBoolean({ value: null } as never)).toBeUndefined();
    expect(toBoolean({ value: '' } as never)).toBeUndefined();
  });

  it('respeta booleanos y convierte texto', () => {
    expect(toBoolean({ value: true } as never)).toBe(true);
    expect(toBoolean({ value: 'true' } as never)).toBe(true);
    expect(toBoolean({ value: 'false' } as never)).toBe(false);
    expect(toBoolean({ value: 'cualquiera' } as never)).toBe(false);
  });
});
