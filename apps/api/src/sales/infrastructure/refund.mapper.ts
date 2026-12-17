import { Money } from '../../common/domain/money';
import { PaymentMethodValue } from '../domain/payment-method';
import {
  RefundEntity,
  RefundPaymentBreakdown,
  RefundSummaryItem,
} from '../domain/refund.entity';
import { toPaymentMethod } from './sale.mapper';

type DecimalLike = { toFixed(digits: number): string };

type RefundRow = {
  id: string;
  number: number;
  saleId: string;
  userId: string;
  voidedById: string;
  total: DecimalLike;
  paymentMethod: string;
  note: string | null;
  reason: string | null;
  saleCreatedAt: Date;
  createdAt: Date;
  user?: { fullName: string };
  voidedBy?: { fullName: string };
  items: Array<{
    id: string;
    productId: string;
    productSku: string;
    productName: string;
    quantity: number;
    unitPrice: DecimalLike;
    subtotal: DecimalLike;
  }>;
};

export const toRefundEntity = (refund: RefundRow): RefundEntity => ({
  id: refund.id,
  number: refund.number,
  saleId: refund.saleId,
  userId: refund.userId,
  userName: refund.user?.fullName,
  voidedById: refund.voidedById,
  voidedByName: refund.voidedBy?.fullName,
  total: Money.fromDecimal(refund.total.toFixed(2)),
  paymentMethod: toPaymentMethod(refund.paymentMethod),
  note: refund.note,
  reason: refund.reason,
  saleCreatedAt: refund.saleCreatedAt,
  createdAt: refund.createdAt,
  items: refund.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    productSku: item.productSku,
    productName: item.productName,
    quantity: item.quantity,
    unitPrice: Money.fromDecimal(item.unitPrice.toFixed(2)),
    subtotal: Money.fromDecimal(item.subtotal.toFixed(2)),
  })),
});

type RefundSummaryRow = {
  id: string;
  number: number;
  saleId: string;
  userId: string;
  total: DecimalLike;
  paymentMethod: string;
  reason: string | null;
  createdAt: Date;
  user: { fullName: string };
  voidedBy: { fullName: string };
  _count: { items: number };
};

export const toRefundSummary = (row: RefundSummaryRow): RefundSummaryItem => ({
  id: row.id,
  number: row.number,
  saleId: row.saleId,
  userId: row.userId,
  userName: row.user.fullName,
  voidedByName: row.voidedBy.fullName,
  total: Money.fromDecimal(row.total.toFixed(2)),
  paymentMethod: toPaymentMethod(row.paymentMethod),
  reason: row.reason,
  createdAt: row.createdAt,
  itemsCount: row._count.items,
});

export const toPaymentBreakdown = (
  paymentMethod: string,
  count: number,
  total: string,
): RefundPaymentBreakdown => ({
  paymentMethod: toPaymentMethod(paymentMethod) as PaymentMethodValue,
  count,
  amount: Money.fromDecimal(Number(total).toFixed(2)),
});
