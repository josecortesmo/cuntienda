import { parseAmount, parseInteger } from '../utils/format';

export const LIMITS = {
  skuMin: 3,
  skuMax: 25,
  productNameMin: 3,
  productNameMax: 50,
  personNameMin: 3,
  personNameMax: 120,
  passwordMin: 8,
  passwordMax: 72,
  emailMax: 254,
  amountMax: 9_999_999_999.99,
  integerMax: 2_147_483_647,
  stockMax: 99_000_000,
  noteMax: 150,
} as const;

const SKU_PATTERN = /^[A-Z0-9-]+$/;
const NAME_PATTERN = /^[\p{L}\p{N} .,'&()-]+$/u;
const PERSON_PATTERN = /^[\p{L}\s'-]+$/u;

export type FieldResult<T> = { value: T | null; error: string | null };

export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function requiredError(label: string): string {
  return `${label} es obligatorio.`;
}

export function validateSku(value: string): FieldResult<string> {
  const normalized = value.trim().toUpperCase();
  if (normalized.length === 0) return { value: null, error: requiredError('El SKU') };
  if (normalized.length < LIMITS.skuMin) {
    return { value: null, error: `Debe tener al menos ${LIMITS.skuMin} caracteres.` };
  }
  if (normalized.length > LIMITS.skuMax) {
    return { value: null, error: `No puede superar ${LIMITS.skuMax} caracteres.` };
  }
  if (!SKU_PATTERN.test(normalized)) {
    return { value: null, error: 'El SKU solo admite letras, números y guiones.' };
  }
  return { value: normalized, error: null };
}

export function validateProductName(value: string): FieldResult<string> {
  const normalized = normalizeWhitespace(value);
  if (normalized.length === 0) return { value: null, error: requiredError('El nombre') };
  if (normalized.length < LIMITS.productNameMin) {
    return { value: null, error: `Debe tener al menos ${LIMITS.productNameMin} caracteres.` };
  }
  if (normalized.length > LIMITS.productNameMax) {
    return { value: null, error: `No puede superar ${LIMITS.productNameMax} caracteres.` };
  }
  if (!NAME_PATTERN.test(normalized)) {
    return {
      value: null,
      error: 'El nombre solo admite letras, números, espacios y signos básicos.',
    };
  }
  return { value: normalized, error: null };
}

export function validatePersonName(value: string): FieldResult<string> {
  const normalized = normalizeWhitespace(value);
  if (normalized.length === 0) {
    return { value: null, error: requiredError('El nombre completo') };
  }
  if (normalized.length < LIMITS.personNameMin) {
    return { value: null, error: `Debe tener al menos ${LIMITS.personNameMin} caracteres.` };
  }
  if (normalized.length > LIMITS.personNameMax) {
    return { value: null, error: `No puede superar ${LIMITS.personNameMax} caracteres.` };
  }
  if (!PERSON_PATTERN.test(normalized)) {
    return {
      value: null,
      error: 'El nombre solo admite letras, espacios, apóstrofo y guion.',
    };
  }
  return { value: normalized, error: null };
}

export function validateEmailAddress(value: string): FieldResult<string> {
  const normalized = normalizeEmail(value);
  if (normalized.length === 0) return { value: null, error: requiredError('El correo') };
  if (normalized.length > LIMITS.emailMax) {
    return { value: null, error: `El correo no puede superar ${LIMITS.emailMax} caracteres.` };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { value: null, error: 'Ingresa un correo válido.' };
  }
  return { value: normalized, error: null };
}

export function validateNewPassword(value: string): string | null {
  if (value.length === 0) return 'La contraseña es obligatoria.';
  const length = Array.from(value).length;
  if (length < LIMITS.passwordMin) {
    return `La contraseña debe tener al menos ${LIMITS.passwordMin} caracteres.`;
  }
  if (length > LIMITS.passwordMax) {
    return 'La contraseña supera el límite permitido.';
  }
  if (!/\p{Lu}/u.test(value)) {
    return 'La contraseña debe incluir al menos una letra mayúscula.';
  }
  if (!/[\p{P}\p{S}]/u.test(value)) {
    return 'La contraseña debe incluir al menos un carácter especial.';
  }
  return null;
}

export function passwordLengthHint(value: string): string {
  const length = Array.from(value).length;
  const remaining = Math.max(0, LIMITS.passwordMin - length);
  const lengthStatus = remaining === 0
    ? `Longitud: ${length}/${LIMITS.passwordMin}; cumplido.`
    : `Longitud: ${length}/${LIMITS.passwordMin}; faltan ${remaining} ${remaining === 1 ? 'carácter' : 'caracteres'}.`;
  const uppercaseStatus = /\p{Lu}/u.test(value)
    ? 'Mayúscula: cumplido.'
    : 'Mayúscula: falta una.';
  const specialStatus = /[\p{P}\p{S}]/u.test(value)
    ? 'Carácter especial: cumplido.'
    : 'Carácter especial: falta uno.';
  return `${lengthStatus} ${uppercaseStatus} ${specialStatus} Se permiten espacios; no cuentan como carácter especial.`;
}

export function validateAmountField(value: string): FieldResult<number> {
  if (value.trim().length === 0) return { value: null, error: requiredError('El monto') };
  const parsed = parseAmount(value);
  if (parsed === null) return { value: null, error: 'Ingresa un monto válido (máximo 2 decimales).' };
  if (parsed > LIMITS.amountMax) {
    return { value: null, error: 'El monto supera el límite permitido.' };
  }
  return { value: parsed, error: null };
}

export function validateIntegerField(
  value: string,
  label: string,
  max: number = LIMITS.integerMax,
): FieldResult<number> {
  if (value.trim().length === 0) return { value: null, error: requiredError(label) };
  const parsed = parseInteger(value);
  if (parsed === null) return { value: null, error: 'Debe ser un entero mayor o igual a 0.' };
  if (parsed > max) {
    return { value: null, error: `No puede superar ${max.toLocaleString('es-CO')}.` };
  }
  return { value: parsed, error: null };
}

export function validateNote(value: string): string | null {
  if (value.trim().length > LIMITS.noteMax) {
    return `La nota no puede superar ${LIMITS.noteMax} caracteres.`;
  }
  return null;
}
