import { describe, expect, it, jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { of } from 'rxjs';
import { RequestLoggingInterceptor } from './request-logging.interceptor';

const buildContext = (headers: Record<string, string>) => {
  const request = { method: 'GET', originalUrl: '/api/health', url: '/api/health', headers } as {
    method: string;
    originalUrl?: string;
    url: string;
    headers: Record<string, string>;
    correlationId?: string;
  };
  const response = { statusCode: 200, setHeader: jest.fn() };

  const context = {
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => response }),
  } as unknown as ExecutionContext;

  return { context, request, response };
};

describe('RequestLoggingInterceptor', () => {
  it('genera y propaga un correlation id', async () => {
    const { context, request, response } = buildContext({});

    await new Promise<void>((resolve) => {
      new RequestLoggingInterceptor()
        .intercept(context, { handle: () => of('ok') })
        .subscribe({ complete: () => resolve() });
    });

    expect(request.correlationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(response.setHeader).toHaveBeenCalledWith('x-correlation-id', request.correlationId);
  });

  it('respeta el correlation id recibido en la cabecera', async () => {
    const { context, request, response } = buildContext({ 'x-correlation-id': 'abc-123' });

    await new Promise<void>((resolve) => {
      new RequestLoggingInterceptor()
        .intercept(context, { handle: () => of('ok') })
        .subscribe({ complete: () => resolve() });
    });

    expect(request.correlationId).toBe('abc-123');
    expect(response.setHeader).toHaveBeenCalledWith('x-correlation-id', 'abc-123');
  });

  it('usa la url cuando la peticion no trae originalUrl', async () => {
    const request = { method: 'GET', url: '/api/health', headers: {} } as {
      method: string;
      originalUrl?: string;
      url: string;
      headers: Record<string, string>;
      correlationId?: string;
    };
    const response = { statusCode: 200, setHeader: jest.fn() };
    const context = {
      switchToHttp: () => ({ getRequest: () => request, getResponse: () => response }),
    } as unknown as ExecutionContext;

    await new Promise<void>((resolve) => {
      new RequestLoggingInterceptor()
        .intercept(context, { handle: () => of('ok') })
        .subscribe({ complete: () => resolve() });
    });

    expect(request.correlationId).toMatch(/^[0-9a-f-]{36}$/);
  });
});
