import { Money } from '../../common/domain/money';

export interface ProductEntity {
  id: string;
  sku: string;
  name: string;
  cost: Money;
  price: Money;
  stock: number;
  minStock: number;
  isActive: boolean;
  createdById: string;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  lowStock: boolean;
}

export interface SaleProduct {
  id: string;
  sku: string;
  name: string;
  cost: Money;
  price: Money;
  stock: number;
}

export interface NewProduct {
  sku: string;
  name: string;
  cost: number;
  price: number;
  stock: number;
  minStock: number;
  createdById: string;
}

export interface ProductChanges {
  sku?: string;
  name?: string;
  cost?: number;
  price?: number;
  stock?: number;
  minStock?: number;
  isActive?: boolean;
  updatedById: string;
}

export interface ProductListQuery {
  page: number;
  limit: number;
  search?: string;
  isActive?: boolean;
  lowStock?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ProductPage {
  data: ProductEntity[];
  total: number;
}
