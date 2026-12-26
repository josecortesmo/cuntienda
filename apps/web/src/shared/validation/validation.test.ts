import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  normalizeEmail,
  normalizeWhitespace,
  passwordLengthHint,
  validateAmountField,
  validateEmailAddress,
  validateIntegerField,
  validateNewPassword,
  validateNote,
  validatePersonName,
  validateProductName,
  validateSku,
} from './index';

describe('normalización', () => {
  it('recorta y colapsa espacios', () => {
    expect(normalizeWhitespace('  Ana   María \n Pérez ')).toBe('Ana María Pérez');
  });

  it('normaliza correo a minúsculas sin espacios', () => {
    expect(normalizeEmail('  Admin@Cuntienda.Local ')).toBe('admin@cuntienda.local');
  });
});

describe('SKU', () => {
  it('exige valor y longitud mínima', () => {
    expect(validateSku('').error).toBe('El SKU es obligatorio.');
    expect(validateSku('AB').error).toBe('Debe tener al menos 3 caracteres.');
  });

  it('solo acepta letras, números y guiones', () => {
    expect(validateSku('CAFÉ 500').error).toBe('El SKU solo admite letras, números y guiones.');
  });

  it('normaliza a mayúsculas', () => {
    expect(validateSku(' caf-500 ')).toEqual({ value: 'CAF-500', error: null });
  });
});

describe('nombres', () => {
  it('rechaza vacío y corto', () => {
    expect(validateProductName('   ').error).toBe('El nombre es obligatorio.');
    expect(validateProductName('ab').error).toBe('Debe tener al menos 3 caracteres.');
  });

  it('acepta acentos y colapsa espacios', () => {
    expect(validateProductName('  Café   molido 500 g ')).toEqual({
      value: 'Café molido 500 g',
      error: null,
    });
  });

  it('rechaza caracteres no permitidos en personas', () => {
    expect(validatePersonName('Ana <script>').error).toBe(
      'El nombre solo admite letras, espacios, apóstrofo y guion.',
    );
    expect(validatePersonName('Ana 123').error).toBe(
      'El nombre solo admite letras, espacios, apóstrofo y guion.',
    );
    expect(validatePersonName("O'Connor-Smith").error).toBeNull();
  });

  it('rechaza nombres de más de 120 caracteres', () => {
    expect(validatePersonName('a'.repeat(LIMITS.personNameMax + 1)).error).toBe(
      'No puede superar 120 caracteres.',
    );
  });
});

describe('correo', () => {
  it('valida formato', () => {
    expect(validateEmailAddress('').error).toBe('El correo es obligatorio.');
    expect(validateEmailAddress('admin@local').error).toBe('Ingresa un correo válido.');
    expect(validateEmailAddress('ADMIN@CUNTIENDA.LOCAL')).toEqual({
      value: 'admin@cuntienda.local',
      error: null,
    });
  });
});

describe('contraseña', () => {
  it('exige longitud mínima y conserva el límite de entrada', () => {
    expect(validateNewPassword('')).toBe('La contraseña es obligatoria.');
    expect(validateNewPassword('1234567')).toContain('al menos 8');
    expect(validateNewPassword('a'.repeat(73))).toContain('límite permitido');
  });

  it('exige mayúscula y carácter especial, y permite espacios', () => {
    expect(validateNewPassword('abcdefgh')).toContain('letra mayúscula');
    expect(validateNewPassword('Abcdefgh')).toContain('carácter especial');
    expect(validateNewPassword('Clave12!')).toBeNull();
    expect(validateNewPassword('PassWord!')).toBeNull();
    expect(validateNewPassword('Clave con espacios! 2026')).toBeNull();
    expect(validateNewPassword('Ábcdefg!')).toBeNull();
  });

  it('muestra el avance de longitud y composición sin revelar la contraseña', () => {
    expect(passwordLengthHint('')).toContain('Longitud: 0/8; faltan 8 caracteres');
    expect(passwordLengthHint('clave123')).toContain('Mayúscula: falta una.');
    expect(passwordLengthHint('Clave123')).toContain('Carácter especial: falta uno.');
    expect(passwordLengthHint('Clave12!')).toContain('Longitud: 8/8; cumplido.');
    expect(passwordLengthHint('Clave secreta!')).not.toContain('Clave secreta');
    expect(passwordLengthHint('clave123')).toContain('Se permiten espacios');
  });
});

describe('montos y enteros', () => {
  it('valida decimales y límite', () => {
    expect(validateAmountField('').error).toBe('El monto es obligatorio.');
    expect(validateAmountField('10.555').error).toContain('máximo 2 decimales');
    expect(validateAmountField('-1').error).toContain('máximo 2 decimales');
    expect(validateAmountField('10000000000').error).toContain('límite');
    expect(validateAmountField('10.55')).toEqual({ value: 10.55, error: null });
  });

  it('valida enteros y límite', () => {
    expect(validateIntegerField('', 'El stock').error).toBe('El stock es obligatorio.');
    expect(validateIntegerField('2.5', 'El stock').error).toContain('entero');
    expect(validateIntegerField('99999999999', 'El stock').error).toContain('superar');
    expect(validateIntegerField('25', 'El stock')).toEqual({ value: 25, error: null });
  });
});

describe('nota', () => {
  it('limita a 150 caracteres', () => {
    expect(validateNote('a'.repeat(LIMITS.noteMax))).toBeNull();
    expect(validateNote('a'.repeat(LIMITS.noteMax + 1))).toContain('150');
  });
});

describe('límites superiores y caracteres especiales', () => {
  it('rechaza SKU por encima del máximo', () => {
    expect(validateSku('A'.repeat(LIMITS.skuMax + 1)).error).toBe('No puede superar 25 caracteres.');
  });

  it('rechaza nombre de producto demasiado largo o con caracteres no permitidos', () => {
    expect(validateProductName('a'.repeat(LIMITS.productNameMax + 1)).error).toBe(
      'No puede superar 50 caracteres.',
    );
    expect(validateProductName('Café @raro').error).toBe(
      'El nombre solo admite letras, números, espacios y signos básicos.',
    );
  });

  it('exige un nombre de persona de al menos 3 caracteres', () => {
    expect(validatePersonName('Al').error).toBe('Debe tener al menos 3 caracteres.');
  });

  it('rechaza correo por encima de la longitud máxima', () => {
    const largo = `${'a'.repeat(LIMITS.emailMax)}@x.co`;
    expect(validateEmailAddress(largo).error).toBe('El correo no puede superar 254 caracteres.');
  });
});
