import { describe, expect, it, jest } from '@jest/globals';
import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

const host = () => {
  const response = { status: jest.fn(() => response), json: jest.fn(() => response) };
  const request = { url: '/api/products' };
  return {
    response,
    host: {
      switchToHttp: () => ({ getResponse: () => response, getRequest: () => request }),
    } as unknown as ArgumentsHost,
  };
};

describe('AllExceptionsFilter', () => {
  it('formatea una HttpException con mensaje estructurado', () => {
    const { response, host: argumentsHost } = host();
    new AllExceptionsFilter().catch(new HttpException({ message: 'No autorizado' }, 401), argumentsHost);

    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, message: 'No autorizado', path: '/api/products' }),
    );
  });

  it('usa el mensaje textual cuando la respuesta es string', () => {
    const { response, host: argumentsHost } = host();
    new AllExceptionsFilter().catch(new HttpException('Fuera de rango', 400), argumentsHost);

    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Fuera de rango' }));
  });

  it('convierte un error desconocido en 500', () => {
    const { response, host: argumentsHost } = host();
    new AllExceptionsFilter().catch(new Error('boom'), argumentsHost);

    expect(response.status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Error interno' }));
  });
});
