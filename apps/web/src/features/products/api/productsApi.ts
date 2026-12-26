import type { Paginated, Product } from '../../../shared/types';
import { request, toQuery } from '../../../shared/api/http';

export type ProductQuery = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  lowStock?: boolean;
  sortBy?: 'name' | 'price' | 'stock' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
};

export type ProductPayload = {
  sku: string;
  name: string;
  cost: number;
  price: number;
  stock: number;
  minStock: number;
};

export const productsApi = {
  list: (params: ProductQuery): Promise<Paginated<Product>> =>
    request<Paginated<Product>>(`/api/products${toQuery(params)}`),
  create: (payload: ProductPayload): Promise<Product> =>
    request<Product>('/api/products', { method: 'POST', body: payload }),
  update: (
    id: string,
    payload: Partial<ProductPayload & { isActive: boolean }>,
  ): Promise<Product> => request<Product>(`/api/products/${id}`, { method: 'PATCH', body: payload }),
  deactivate: (id: string): Promise<void> =>
    request<void>(`/api/products/${id}`, { method: 'DELETE' }),
};
