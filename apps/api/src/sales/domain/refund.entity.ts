import { Money } from '../../common/domain/money';
import { PaymentMethodValue } from './payment-method';

export const formatRefundCode = (number: number): string => `DEV-${String(number).padStart(6, '0')}`;

export interface RefundItemEntity {
  id: string;
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: Money;
  subtotal: Money;
}

export interface RefundEntity {
  id: string;
  number: number;
  saleId: string;
  userId: string;
  userName?: string;
  voidedById: string;
  voidedByName?: string;
  total: Money;
  paymentMethod: PaymentMethodValue;
  note: string | null;
  reason: string | null;
  saleCreatedAt: Date;
  createdAt: Date;
  items: RefundItemEntity[];
}

export interface NewRefundItem {
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  unitCost: Money;
  unitPrice: Money;
  subtotal: Money;
}

export interface VoidSaleInput {
  saleId: string;
  voidedById: string;
  reason: string | null;
}

export interface RefundSummaryItem {
  id: string;
  number: number;
  saleId: string;
  userId: string;
  userName: string;
  voidedByName: string;
  total: Money;
  paymentMethod: PaymentMethodValue;
  reason: string | null;
  createdAt: Date;
  itemsCount: number;
}

export interface RefundListQuery {
  page: number;
  limit: number;
  from?: Date;
  to?: Date;
}

export interface RefundListResult {
  data: RefundSummaryItem[];
  total: number;
  totalAmount: Money;
}

export interface RefundIndicatorQuery {
  from: Date;
  to: Date;
  groupBy: 'day' | 'month';
}

export interface RefundIndicatorPoint {
  date: string;
  count: number;
  amount: Money;
}

export interface RefundPaymentBreakdown {
  paymentMethod: PaymentMethodValue;
  count: number;
  amount: Money;
}

export interface RefundIndicatorResult {
  count: number;
  totalAmount: Money;
  byPaymentMethod: RefundPaymentBreakdown[];
  series: RefundIndicatorPoint[];
}
