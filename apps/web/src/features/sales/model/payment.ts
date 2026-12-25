import type { PaymentMethod } from '../../../shared/types';

export const PAYMENT_OPTIONS: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'CARD', label: 'Tarjeta' },
  { value: 'TRANSFER', label: 'Transferencia' },
];

export function paymentMethodLabel(method: PaymentMethod): string {
  return PAYMENT_OPTIONS.find((option) => option.value === method)?.label ?? method;
}
