import type { Health } from '../types';
import { request } from './http';

export const healthApi = (): Promise<Health> => request<Health>('/api/health', { auth: false });
