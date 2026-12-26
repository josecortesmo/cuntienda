import type { AuthUser } from '../types';

/* ---------- Dinero en centavos enteros ---------- */

export function toCents(value: string | number): number {
  const parsed = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
}

const moneyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
  return moneyFormatter.format(cents / 100);
}

export function formatMoney(value: string | number): string {
  return formatCents(toCents(value));
}

const numberFormatter = new Intl.NumberFormat('es-CO');

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/* ---------- Fechas ---------- */

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

/* ---------- Permisos de interfaz (la API sigue siendo la autoridad) ---------- */

export function isAdmin(user: AuthUser | null): boolean {
  return user?.role === 'ADMIN';
}

export function canManageProducts(user: AuthUser | null): boolean {
  return isAdmin(user);
}

export function canManageUsers(user: AuthUser | null): boolean {
  return isAdmin(user);
}

/* ---------- Validación de formularios ---------- */

export function validateText(value: string, min: number, max: number): string | null {
  const text = value.trim();
  if (text.length < min) return `Debe tener al menos ${min} caracteres.`;
  if (text.length > max) return `Debe tener máximo ${max} caracteres.`;
  return null;
}

export function parseAmount(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  const cents = parsed * 100;
  if (Math.abs(cents - Math.round(cents)) > 1e-6) return null;
  return parsed;
}

export function parseInteger(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) return null;
  return parsed;
}

export function hasEmailShape(value: string): boolean {
  if (/\s/.test(value)) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (local.length === 0 || domain.length === 0) return false;
  const lastDot = domain.lastIndexOf('.');
  return lastDot > 0 && lastDot < domain.length - 1;
}

export function isValidEmail(value: string): boolean {
  return hasEmailShape(value.trim());
}
