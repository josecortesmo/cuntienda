import { describe, expect, it } from 'vitest';
import {
  maskDecimal,
  maskDigits,
  maskEmail,
  maskNote,
  maskPassword,
  maskPersonName,
  maskProductName,
  maskSku,
} from './inputMasks';

describe('maskPersonName', () => {
  it('solo admite letras, espacios, apóstrofo y guion', () => {
    expect(maskPersonName('Ana 123 <Pérez>', 120)).toBe('Ana Pérez');
    expect(maskPersonName("O'Connor-Smith", 120)).toBe("O'Connor-Smith");
  });

  it('colapsa espacios y corta en el límite', () => {
    expect(maskPersonName('  Ana   María  ', 120)).toBe('Ana María ');
    expect(maskPersonName('abcdef', 3)).toBe('abc');
  });
});

describe('maskProductName', () => {
  it('permite números y signos básicos, bloquea símbolos', () => {
    expect(maskProductName('Café 500 g #1', 120)).toBe('Café 500 g 1');
  });
});

describe('maskSku', () => {
  it('mayúsculas, solo letras/números/guion y límite', () => {
    expect(maskSku('caf 500!', 40)).toBe('CAF500');
    expect(maskSku('abcdefghij', 4)).toBe('ABCD');
  });
});

describe('maskEmail', () => {
  it('quita espacios y pasa a minúsculas', () => {
    expect(maskEmail(' Admin @Cuntienda.Local ', 254)).toBe('admin@cuntienda.local');
  });
});

describe('maskPassword', () => {
  it('conserva espacios y símbolos y respeta el límite', () => {
    expect(maskPassword('Clave con símbolos! 2026', 72)).toBe('Clave con símbolos! 2026');
    expect(maskPassword('abcdef', 4)).toBe('abcd');
    expect(maskPassword('😀'.repeat(73), 72)).toBe('😀'.repeat(72));
  });
});

describe('maskDigits', () => {
  it('solo números y límite', () => {
    expect(maskDigits('12a3', 10)).toBe('123');
    expect(maskDigits('123456', 3)).toBe('123');
  });
});

describe('maskDecimal', () => {
  it('admite un punto y hasta dos decimales', () => {
    expect(maskDecimal('12.345')).toBe('12.34');
    expect(maskDecimal('12a.5b')).toBe('12.5');
    expect(maskDecimal('12.')).toBe('12.');
    expect(maskDecimal('00.50')).toBe('0.50');
  });
});

describe('maskNote', () => {
  it('corta al máximo', () => {
    expect(maskNote('abcdef', 3)).toBe('abc');
  });
});
