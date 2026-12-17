import { Money } from '../../common/domain/money';
import { PaymentMethodValue } from './payment-method';

export type { PaymentMethodValue };

export class InsufficientStockError extends Error {
  constructor(productName: string) {
    super(`Stock insuficiente para ${productName}`);
    this.name = 'InsufficientStockError';
  }
}

export interface SaleItemEntity {
  id: string;
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: Money;
  subtotal: Money;
}

export interface SaleEntity {
  id: string;
  userId: string;
  userName?: string;
  total: Money;
  paymentMethod: PaymentMethodValue;
  note: string | null;
  createdAt: Date;
  updatedById: string | null;
  voided: boolean;
  refundCode: string | null;
  items: SaleItemEntity[];
}

export interface SaleSummary {
  id: string;
  userId: string;
  userName: string;
  total: Money;
  paymentMethod: PaymentMethodValue;
  itemsCount: number;
  createdAt: Date;
  voided: boolean;
}

export interface NewSaleItem {
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  unitCost: Money;
  unitPrice: Money;
  subtotal: Money;
}

export interface NewSale {
  userId: string;
  note?: string | null;
  paymentMethod: PaymentMethodValue;
  total: Money;
  items: NewSaleItem[];
}

export interface SaleListQuery {
  page: number;
  limit: number;
  from?: Date;
  to?: Date;
  userId?: string;
  search?: string;
  paymentMethod?: PaymentMethodValue;
}

export interface PaymentTotal {
  paymentMethod: PaymentMethodValue;
  count: number;
  amount: Money;
}

export interface SaleListResult {
  data: SaleSummary[];
  total: number;
  totalAmount: Money;
  paymentTotals: PaymentTotal[];
}

export interface IndicatorPoint {
  date: string;
  count: number;
  amount: Money;
  cost: Money;
  profit: Money;
}

export interface PaymentBreakdown {
  method: PaymentMethodValue;
  count: number;
  amount: Money;
}

export interface TopProduct {
  productId: string;
  name: string;
  quantity: number;
  amount: Money;
}

export interface IndicatorResult {
  count: number;
  totalAmount: Money;
  costAmount: Money;
  profitAmount: Money;
  top: TopProduct[];
  series: IndicatorPoint[];
  payments: PaymentBreakdown[];
  voidedCount: number;
  voidedAmount: Money;
}

export interface IndicatorQuery {
  from: Date;
  to: Date;
  groupBy: 'day' | 'month';
  topLimit: number;
}
