import { getSessionToken, sessionChanged } from '../session';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charAt(end - 1) === '/') end -= 1;
  return value.slice(0, end);
}

const configuredOrigin = stripTrailingSlashes(
  (import.meta.env.VITE_PUBLIC_API_ORIGIN ?? '').trim(),
);
const DEFAULT_TIMEOUT_MS = 15000;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
};

export function toQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export async function request<T>(
  path: `/api/${string}`,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.auth !== false && sessionChanged()) {
    throw new ApiError(0, 'La sesión cambió en otra pestaña. Vuelve a intentar.');
  }
  const token = options.auth === false ? null : getSessionToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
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

  if (
    response.status === 401 &&
    options.auth !== false &&
    token !== null &&
    getSessionToken() === token
  ) {
    window.dispatchEvent(new Event('cuntienda:unauthorized'));
  }

  if (response.status === 204) return undefined as T;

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
