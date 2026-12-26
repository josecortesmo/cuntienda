import type { Paginated, UserItem } from '../../../shared/types';
import { request, toQuery } from '../../../shared/api/http';

export type UserQuery = {
  page?: number;
  limit?: number;
  search?: string;
  role?: 'ADMIN' | 'CASHIER';
  isActive?: boolean;
};

export type NewUserPayload = {
  email: string;
  password: string;
  fullName: string;
  role?: 'ADMIN' | 'CASHIER';
};

export const usersApi = {
  list: (params: UserQuery): Promise<Paginated<UserItem>> =>
    request<Paginated<UserItem>>(`/api/users${toQuery(params)}`),
  create: (payload: NewUserPayload): Promise<UserItem> =>
    request<UserItem>('/api/users', { method: 'POST', body: payload }),
  update: (
    id: string,
    payload: Partial<{ fullName: string; role: 'ADMIN' | 'CASHIER'; isActive: boolean }>,
  ): Promise<UserItem> => request<UserItem>(`/api/users/${id}`, { method: 'PATCH', body: payload }),
  resetPassword: (id: string, newPassword: string): Promise<void> =>
    request<void>(`/api/users/${id}/password`, { method: 'PATCH', body: { newPassword } }),
  deactivate: (id: string): Promise<void> =>
    request<void>(`/api/users/${id}`, { method: 'DELETE' }),
};
