import 'reflect-metadata';
import { describe, expect, it } from '@jest/globals';
import { plainToInstance } from 'class-transformer';
import { CreateSaleDto, IndicatorsQueryDto, QueryRefundsDto, QuerySalesDto, SaleItemDto } from '../sales/sales.dto';
import { QueryProductsDto } from '../products/products.dto';
import { CreateUserDto, QueryUsersDto } from '../users/users.dto';
import { LoginDto } from '../auth/auth.dto';

describe('DTO - transformaciones de class-transformer', () => {
  it('convierte page y limit a número en QuerySalesDto', () => {
    const dto = plainToInstance(QuerySalesDto, { page: '2', limit: '5' });
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(5);
  });

  it('transforma los items anidados de CreateSaleDto a SaleItemDto', () => {
    const dto = plainToInstance(CreateSaleDto, {
      items: [{ productId: '7f1e8a4e-1111-4111-8111-111111111111', quantity: 2 }],
    });
    expect(dto.items[0]).toBeInstanceOf(SaleItemDto);
  });

  it('convierte topLimit en IndicatorsQueryDto', () => {
    const dto = plainToInstance(IndicatorsQueryDto, { topLimit: '3' });
    expect(dto.topLimit).toBe(3);
  });

  it('convierte page y limit en QueryRefundsDto', () => {
    const dto = plainToInstance(QueryRefundsDto, { page: '1', limit: '10' });
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
  });

  it('convierte page y limit en QueryProductsDto', () => {
    const dto = plainToInstance(QueryProductsDto, { page: '3', limit: '25' });
    expect(dto.page).toBe(3);
    expect(dto.limit).toBe(25);
  });

  it('convierte page y limit en QueryUsersDto', () => {
    const dto = plainToInstance(QueryUsersDto, { page: '4', limit: '15' });
    expect(dto.page).toBe(4);
    expect(dto.limit).toBe(15);
  });

  it('normaliza el correo en LoginDto y CreateUserDto', () => {
    const login = plainToInstance(LoginDto, { email: '  ADMIN@CUNTIENDA.LOCAL  ', password: 'Clave1234' });
    const user = plainToInstance(CreateUserDto, {
      email: '  Nuevo@Cuntienda.Local ',
      password: 'Clave1234',
      fullName: 'Usuario Nuevo',
    });
    expect(login.email).toBe('admin@cuntienda.local');
    expect(user.email).toBe('nuevo@cuntienda.local');
  });

  it('conserva el valor original cuando el correo no es texto', () => {
    const login = plainToInstance(LoginDto, {
      email: 123 as unknown as string,
      password: 'Clave1234',
    });
    const user = plainToInstance(CreateUserDto, {
      email: 456 as unknown as string,
      password: 'Clave1234',
      fullName: 'Usuario Nuevo',
    });

    expect(login.email as unknown).toBe(123);
    expect(user.email as unknown).toBe(456);
  });
});
