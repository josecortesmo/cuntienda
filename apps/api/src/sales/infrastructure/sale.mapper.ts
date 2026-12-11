import { Money } from '../../common/domain/money';
import { PaymentMethodValue, SaleEntity, SaleSummary } from '../domain/sale.entity';

type SaleRow = {
  id: string;
  userId: string;
  total: { toFixed(digits: number): string };
  paymentMethod: string;
  note: string | null;
  createdAt: Date;
  updatedById: string | null;
  user?: { fullName: string };
  items: Array<{
    id: string;
    productId: string;
    productSku: string;
    productName: string;
    quantity: number;
    unitPrice: { toFixed(digits: number): string };
    subtotal: { toFixed(digits: number): string };
  }>;
};

export const toSaleEntity = (sale: SaleRow): SaleEntity => ({
  id: sale.id,
  userId: sale.userId,
  userName: sale.user?.fullName,
  total: Money.fromDecimal(sale.total.toFixed(2)),
  paymentMethod: sale.paymentMethod as PaymentMethodValue,
  note: sale.note,
  createdAt: sale.createdAt,
  updatedById: sale.updatedById,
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
  total: { toFixed(digits: number): string };
  paymentMethod: string;
  createdAt: Date;
  user: { fullName: string };
  _count: { items: number };
};

export const toSaleSummary = (row: SummaryRow): SaleSummary => ({
  id: row.id,
  userId: row.userId,
  userName: row.user.fullName,
  total: Money.fromDecimal(row.total.toFixed(2)),
  paymentMethod: row.paymentMethod as PaymentMethodValue,
  itemsCount: row._count.items,
  createdAt: row.createdAt,
});
