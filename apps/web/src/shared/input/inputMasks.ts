const PERSON_ALLOWED = /[^\p{L}\s'-]/gu;
const SKU_ALLOWED = /[^A-Z0-9-]/g;
const PRODUCT_ALLOWED = /[^\p{L}\p{N}\s.,'&()-]/gu;
const SPACES = /\s/g;
const DIGITS_ONLY = /\D/g;

function collapseSpaces(value: string): string {
  return value.replace(/\s{2,}/g, ' ').replace(/^\s+/, '');
}

export function maskPersonName(value: string, maxLength: number): string {
  return collapseSpaces(value.replace(PERSON_ALLOWED, '')).slice(0, maxLength);
}

export function maskProductName(value: string, maxLength: number): string {
  return collapseSpaces(value.replace(PRODUCT_ALLOWED, '')).slice(0, maxLength);
}

export function maskSku(value: string, maxLength: number): string {
  return value.toUpperCase().replace(SKU_ALLOWED, '').slice(0, maxLength);
}

export function maskEmail(value: string, maxLength: number): string {
  return value.replace(SPACES, '').toLowerCase().slice(0, maxLength);
}

export function maskPassword(value: string, maxLength: number): string {
  return Array.from(value).slice(0, maxLength).join('');
}

export function maskDigits(value: string, maxLength: number): string {
  return value.replace(DIGITS_ONLY, '').slice(0, maxLength);
}

export function maskDecimal(value: string, maxIntegerDigits = 10): string {
  const cleaned = value.replace(/[^\d.]/g, '');
  const [rawInteger, ...rawDecimals] = cleaned.split('.');
  const integer = rawInteger.replace(/^0+(?=\d)/, '').slice(0, maxIntegerDigits);
  if (rawDecimals.length === 0) return integer;
  return `${integer}.${rawDecimals.join('').slice(0, 2)}`;
}

export function maskNote(value: string, maxLength: number): string {
  return value.slice(0, maxLength);
}
