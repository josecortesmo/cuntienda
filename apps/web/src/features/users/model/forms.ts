import type { Role } from '../../../shared/types';

export type UserCreateForm = { fullName: string; email: string; password: string; role: Role };
export type UserEditForm = { fullName: string; role: Role; isActive: boolean };
export type UserFormErrors = Partial<Record<'fullName' | 'email' | 'password', string>>;
export type UserSummary = { total: number; active: number; admins: number; cashiers: number };

export const EMPTY_USER_CREATE: UserCreateForm = {
  fullName: '',
  email: '',
  password: '',
  role: 'CASHIER',
};
