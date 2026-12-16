export type Role = 'ADMIN' | 'CASHIER';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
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
}

export interface SalesList {
  data: SaleListItem[];
  meta: PageMeta;
  totals: { count: number; amount: string };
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
