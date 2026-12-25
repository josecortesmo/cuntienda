import type { RefundDetail, RefundsList } from '../../../shared/types';
import { request, toQuery } from '../../../shared/api/http';

export const refundsApi = {
  list: (params: { page?: number; limit?: number; from?: string; to?: string }): Promise<RefundsList> =>
    request<RefundsList>(`/api/refunds${toQuery(params)}`),
  findOne: (id: string): Promise<RefundDetail> => request<RefundDetail>(`/api/refunds/${id}`),
};
