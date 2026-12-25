import type { AuthProfile, LoginResponse } from '../../../shared/types';
import { request } from '../../../shared/api/http';

export const authApi = {
  login: (email: string, password: string): Promise<LoginResponse> =>
    request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    }),
  me: (): Promise<AuthProfile> => request<AuthProfile>('/api/auth/me'),
  changePassword: (currentPassword: string, newPassword: string): Promise<void> =>
    request<void>('/api/auth/password', {
      method: 'PATCH',
      body: { currentPassword, newPassword },
    }),
};
