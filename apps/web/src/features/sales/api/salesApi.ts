import type { Indicators, PaymentMethod, Sale, SalesList, VoidSaleResult } from '../../../shared/types';
import { request, toQuery } from '../../../shared/api/http';

export const salesApi = {
  create: (payload: {
    items: Array<{ productId: string; quantity: number }>;
    note?: string;
    paymentMethod?: PaymentMethod;
  }): Promise<Sale> => request<Sale>('/api/sales', { method: 'POST', body: payload }),
  list: (params: {
    page?: number;
    limit?: number;
    from?: string;
    to?: string;
    userId?: string;
    search?: string;
    paymentMethod?: PaymentMethod;
  }): Promise<SalesList> => request<SalesList>(`/api/sales${toQuery(params)}`),
  findOne: (id: string): Promise<Sale> => request<Sale>(`/api/sales/${id}`),
  indicators: (params: {
    from?: string;
    to?: string;
    groupBy?: 'day' | 'month';
    topLimit?: number;
  }): Promise<Indicators> => request<Indicators>(`/api/sales/indicators${toQuery(params)}`),
  voidSale: (id: string, reason?: string): Promise<VoidSaleResult> =>
    request<VoidSaleResult>(`/api/sales/${id}/void`, {
      method: 'POST',
      body: { reason: reason?.trim() || undefined },
    }),
};
