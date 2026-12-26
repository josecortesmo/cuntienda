import type { SaleItem } from '../../../shared/types';

const MAX_NAMES = 2;
const MAX_NAME_LENGTH = 20;

export function shortProductName(name: string, maxLength = MAX_NAME_LENGTH): string {
  const trimmed = name.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength - 1).trimEnd()}…`;
}

export function summarizeSaleProducts(items: SaleItem[]): string {
  if (items.length === 0) return '—';
  const names = items.slice(0, MAX_NAMES).map((item) => shortProductName(item.productName));
  const extra = items.length - names.length;
  return extra > 0 ? `${names.join(', ')} +${extra} más` : names.join(', ');
}

export function countUnits(items: SaleItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}
