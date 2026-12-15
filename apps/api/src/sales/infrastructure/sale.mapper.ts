import { Money } from '../../common/domain/money';
import { PaymentMethodValue } from '../domain/payment-method';
import { SaleEntity, SaleSummary } from '../domain/sale.entity';
import { formatRefundCode } from '../domain/refund.entity';

type DecimalLike = { toFixed(digits: number): string };

type SaleRow = {
  id: string;
  userId: string;
  total: DecimalLike;
  paymentMethod: string;
  note: string | null;
  createdAt: Date;
  updatedById: string | null;
  user?: { fullName: string };
  refund?: { number: number } | null;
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

export const toPaymentMethod = (value: string): PaymentMethodValue =>
  value === 'TRANSFER' ? 'TRANSFER' : value === 'CARD' ? 'CARD' : 'CASH';

export const toSaleEntity = (sale: SaleRow): SaleEntity => ({
  id: sale.id,
  userId: sale.userId,
  userName: sale.user?.fullName,
  total: Money.fromDecimal(sale.total.toFixed(2)),
  paymentMethod: toPaymentMethod(sale.paymentMethod),
  note: sale.note,
  createdAt: sale.createdAt,
  updatedById: sale.updatedById,
  voided: Boolean(sale.refund),
  refundCode: sale.refund ? formatRefundCode(sale.refund.number) : null,
  items: sale.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    productSku: item.productSku,
    productName: item.productName,
    quantity: item.quantity,
    unitPrice: Money.fromDecimal(item.unitPrice.toFixed(2)),
    subtotal: Money.fromDecimal(item.subtotal.toFixed(2)),
  })),
});

type SummaryRow = {
  id: string;
  userId: string;
  total: DecimalLike;
  paymentMethod: string;
  createdAt: Date;
  user: { fullName: string };
  _count: { items: number };
  refund?: { number: number } | null;
};

export const toSaleSummary = (row: SummaryRow): SaleSummary => ({
  id: row.id,
  userId: row.userId,
  userName: row.user.fullName,
  total: Money.fromDecimal(row.total.toFixed(2)),
  paymentMethod: toPaymentMethod(row.paymentMethod),
  itemsCount: row._count.items,
  createdAt: row.createdAt,
  voided: Boolean(row.refund),
});
