/// <reference types="vite/client" />

import type {
  AuthProfile,
  Health,
  Indicators,
  LoginResponse,
  Paginated,
  PaymentMethod,
  Product,
  RefundDetail,
  RefundsList,
  Sale,
  SalesList,
  UserItem,
  VoidSaleResult,
} from '../types';
import { getSessionToken, sessionChanged } from '../session';

/**
 * Cliente HTTP de CUNTienda.
 * Sesión JWT persistente, administrada por el módulo de sesiones.
 */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

const configuredOrigin = (import.meta.env.VITE_PUBLIC_API_ORIGIN ?? '')
  .trim()
  .replace(/\/+$/, '');

const TIMEOUT_MS = 15000;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
};

function toQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

async function request<T>(path: `/api/${string}`, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.auth !== false && sessionChanged()) {
    throw new ApiError(0, 'La sesión cambió en otra pestaña. Vuelve a intentar.');
  }
  const token = options.auth === false ? null : getSessionToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), options.timeoutMs ?? TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${configuredOrigin}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) {
      throw new ApiError(0, 'La solicitud tardó demasiado. Verifica tu conexión e intenta de nuevo.');
    }
    throw new ApiError(0, 'No se pudo conectar con la API. Verifica que el servicio esté activo.');
  } finally {
    window.clearTimeout(timer);
  }

  // Solo una respuesta correspondiente a la sesion vigente
  // puede provocar su cierre.
  if (
    response.status === 401 &&
    options.auth !== false &&
    token !== null &&
    getSessionToken() === token
  ) {
    window.dispatchEvent(new Event('cuntienda:unauthorized'));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let payload: unknown;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    let message = `Error ${response.status}`;
    if (payload && typeof payload === 'object' && 'message' in payload) {
      const raw = (payload as { message: unknown }).message;
      message = Array.isArray(raw) ? raw.map(String).join('. ') : String(raw);
    } else if (typeof payload === 'string' && payload.trim()) {
      message = payload;
    }
    throw new ApiError(response.status, message);
  }

  return payload as T;
}

export const api = {
  auth: {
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
  },

  health: (): Promise<Health> => request<Health>('/api/health', { auth: false }),

  products: {
    list: (params: {
      page?: number;
      limit?: number;
      search?: string;
      isActive?: boolean;
      lowStock?: boolean;
      sortBy?: 'name' | 'price' | 'stock' | 'createdAt';
      sortOrder?: 'asc' | 'desc';
    }): Promise<Paginated<Product>> =>
      request<Paginated<Product>>(`/api/products${toQuery(params)}`),

    create: (payload: {
      sku: string;
      name: string;
      cost: number;
      price: number;
      stock: number;
      minStock: number;
    }): Promise<Product> => request<Product>('/api/products', { method: 'POST', body: payload }),

    update: (
      id: string,
      payload: Partial<{
        sku: string;
        name: string;
        cost: number;
        price: number;
        stock: number;
        minStock: number;
        isActive: boolean;
      }>,
    ): Promise<Product> =>
      request<Product>(`/api/products/${id}`, { method: 'PATCH', body: payload }),

    deactivate: (id: string): Promise<void> =>
      request<void>(`/api/products/${id}`, { method: 'DELETE' }),
  },

  users: {
    list: (params: {
      page?: number;
      limit?: number;
      search?: string;
      role?: 'ADMIN' | 'CASHIER';
      isActive?: boolean;
    }): Promise<Paginated<UserItem>> =>
      request<Paginated<UserItem>>(`/api/users${toQuery(params)}`),

    create: (payload: {
      email: string;
      password: string;
      fullName: string;
      role?: 'ADMIN' | 'CASHIER';
    }): Promise<UserItem> => request<UserItem>('/api/users', { method: 'POST', body: payload }),

    update: (
      id: string,
      payload: Partial<{ fullName: string; role: 'ADMIN' | 'CASHIER'; isActive: boolean }>,
    ): Promise<UserItem> =>
      request<UserItem>(`/api/users/${id}`, { method: 'PATCH', body: payload }),

    resetPassword: (id: string, newPassword: string): Promise<void> =>
      request<void>(`/api/users/${id}/password`, {
        method: 'PATCH',
        body: { newPassword },
      }),

    deactivate: (id: string): Promise<void> =>
      request<void>(`/api/users/${id}`, { method: 'DELETE' }),
  },

  sales: {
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
  },

  refunds: {
    list: (params: {
      page?: number;
      limit?: number;
      from?: string;
      to?: string;
    }): Promise<RefundsList> => request<RefundsList>(`/api/refunds${toQuery(params)}`),
    findOne: (id: string): Promise<RefundDetail> => request<RefundDetail>(`/api/refunds/${id}`),
  },
};
