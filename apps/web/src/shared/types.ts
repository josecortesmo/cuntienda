export type Role = 'ADMIN' | 'CASHIER';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface AuthProfile extends AuthUser {
  isActive: boolean;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export interface Health {
  status: 'ok' | 'degraded';
  api: 'up';
  db: 'up' | 'down';
  timestamp: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  cost: string;
  price: string;
  stock: number;
  minStock: number;
  isActive: boolean;
  lowStock: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  id: string;
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: string;
  subtotal: string;
}

export type PaymentMethod = 'CASH' | 'TRANSFER' | 'CARD';

export interface Sale {
  id: string;
  userId: string;
  userName?: string;
  total: string;
  paymentMethod: PaymentMethod;
  note: string | null;
  createdAt: string;
  voided: boolean;
  refundCode: string | null;
  items: SaleItem[];
}

export interface SaleListItem {
  id: string;
  userId: string;
  userName: string;
  total: string;
  paymentMethod: PaymentMethod;
  itemsCount: number;
  createdAt: string;
  voided: boolean;
}

export interface PaymentTotal {
  paymentMethod: PaymentMethod;
  count: number;
  amount: string;
}

export interface SalesList {
  data: SaleListItem[];
  meta: PageMeta;
  totals: {
    count: number;
    amount: string;
    byPaymentMethod: PaymentTotal[];
    allPayments: { count: number; amount: string };
  };
}

export interface RefundListItem {
  id: string;
  number: number;
  code: string;
  saleId: string;
  userId: string;
  userName: string;
  voidedByName: string;
  total: string;
  paymentMethod: PaymentMethod;
  reason: string | null;
  createdAt: string;
  itemsCount: number;
}

export interface RefundDetail extends RefundListItem {
  voidedById: string;
  note: string | null;
  saleCreatedAt: string;
  items: SaleItem[];
}

export interface RefundsList {
  data: RefundListItem[];
  meta: PageMeta;
  totals: { count: number; amount: string };
}

export interface VoidSaleResult {
  id: string;
  number: number;
  code: string;
  saleId: string;
  total: string;
  paymentMethod: PaymentMethod;
  reason: string | null;
  createdAt: string;
}

export interface IndicatorPoint {
  date: string;
  salesCount: number;
  amount: string;
  cost: string;
  profit: string;
}

export interface Indicators {
  from: string;
  to: string;
  salesCount: number;
  totalAmount: string;
  costAmount: string;
  profitAmount: string;
  marginPercent: number;
  averageTicket: string;
  voidedCount: number;
  voidedAmount: string;
  topProducts: Array<{ productId: string; name: string; quantity: number; amount: string }>;
  payments: Array<{ method: PaymentMethod; count: number; amount: string }>;
  series: IndicatorPoint[];
}

export interface UserItem {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
