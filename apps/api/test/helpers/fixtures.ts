import { jest } from '@jest/globals';
import { Prisma } from '@prisma/client';
import type { PrismaService } from '../../src/prisma/prisma.service';
import type { AuthUser } from '../../src/common/auth.decorators';
import { Money } from '../../src/common/domain/money';
import type { ProductEntity, SaleProduct } from '../../src/products/domain/product.entity';
import type { SaleEntity, SaleSummary } from '../../src/sales/domain/sale.entity';
import type { RefundEntity, RefundSummaryItem } from '../../src/sales/domain/refund.entity';
import type { UserEntity, UserWithSecret } from '../../src/users/domain/user.entity';

export const fn = (value?: unknown) => {
  const mock = jest.fn();
  mock.mockResolvedValue(value);
  return mock;
};

export const createPrisma = () => {
  const mock = {
    $connect: fn(),
    $disconnect: fn(),
    $queryRaw: fn([]),
    $transaction: jest.fn((arg: unknown) => {
      if (Array.isArray(arg)) return Promise.all(arg as Array<Promise<unknown>>);
      return (arg as (tx: unknown) => Promise<unknown>)(mock);
    }),
    user: {
      findUnique: fn(null),
      findFirst: fn(null),
      findMany: fn([]),
      count: fn(0),
      create: fn({}),
      update: fn({}),
    },
    product: {
      findUnique: fn(null),
      findMany: fn([]),
      count: fn(0),
      create: fn({}),
      update: fn({}),
      updateMany: fn({ count: 1 }),
    },
    sale: {
      create: fn({}),
      findUnique: fn(null),
      findMany: fn([]),
      count: fn(0),
      aggregate: fn({ _sum: { total: null }, _count: 0 }),
      groupBy: fn([]),
    },
    saleItem: { groupBy: fn([]) },
    refund: {
      create: fn({}),
      findUnique: fn(null),
      findMany: fn([]),
      count: fn(0),
      aggregate: fn({ _sum: { total: null }, _count: 0 }),
      groupBy: fn([]),
    },
    auditLog: { create: fn({}) },
  };

  return mock;
};

export type PrismaMock = ReturnType<typeof createPrisma>;
export const asPrisma = (mock: PrismaMock) => mock as unknown as PrismaService;

export interface UserRepositoryFake {
  findByEmail: ReturnType<typeof fn>;
  findById: ReturnType<typeof fn>;
  findSecretById: ReturnType<typeof fn>;
  isAdmin: ReturnType<typeof fn>;
  countActiveAdminsExcluding: ReturnType<typeof fn>;
  list: ReturnType<typeof fn>;
  create: ReturnType<typeof fn>;
  update: ReturnType<typeof fn>;
}

export const createUserRepo = (): UserRepositoryFake => ({
  findByEmail: fn(null),
  findById: fn(null),
  findSecretById: fn(null),
  isAdmin: fn(false),
  countActiveAdminsExcluding: fn(0),
  list: fn({ data: [], total: 0 }),
  create: fn(null),
  update: fn(null),
});

export interface ProductRepositoryFake {
  list: ReturnType<typeof fn>;
  findById: ReturnType<typeof fn>;
  findBySku: ReturnType<typeof fn>;
  findForSale: ReturnType<typeof fn>;
  create: ReturnType<typeof fn>;
  update: ReturnType<typeof fn>;
}

export const createProductRepo = (): ProductRepositoryFake => ({
  list: fn({ data: [], total: 0 }),
  findById: fn(null),
  findBySku: fn(null),
  findForSale: fn([]),
  create: fn(null),
  update: fn(null),
});

export interface SaleRepositoryFake {
  create: ReturnType<typeof fn>;
  list: ReturnType<typeof fn>;
  findById: ReturnType<typeof fn>;
  indicators: ReturnType<typeof fn>;
}

export const createSaleRepo = (): SaleRepositoryFake => ({
  create: fn(null),
  list: fn({ data: [], total: 0, totalAmount: Money.zero() }),
  findById: fn(null),
  indicators: fn({ count: 0, totalAmount: Money.zero(), top: [], series: [], voidedCount: 0, voidedAmount: Money.zero() }),
});

export const createTokenIssuer = () => ({ issue: fn('token-de-prueba') });
export const createAudit = () => ({ log: fn(undefined) });

export const actor: AuthUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'admin@cuntienda.local',
  role: 'ADMIN',
  fullName: 'Administrador',
};

export const userEntity = (overrides: Partial<UserEntity> = {}): UserEntity => ({
  id: actor.id,
  email: actor.email,
  fullName: actor.fullName,
  role: 'ADMIN',
  isActive: true,
  createdById: null,
  updatedById: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  ...overrides,
});

export const userSecret = (overrides: Partial<UserWithSecret> = {}): UserWithSecret => ({
  ...userEntity(),
  passwordHash: 'hash',
  ...overrides,
});

export const productEntity = (overrides: Partial<ProductEntity> = {}): ProductEntity => ({
  id: '22222222-2222-4222-8222-222222222222',
  sku: 'CAF-001',
  name: 'Cafe 500 g',
  cost: Money.fromDecimal('1000.00'),
  price: Money.fromDecimal('1500.00'),
  stock: 5,
  minStock: 2,
  isActive: true,
  createdById: actor.id,
  updatedById: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  lowStock: false,
  ...overrides,
});

export const saleProduct = (overrides: Partial<SaleProduct> = {}): SaleProduct => ({
  id: '22222222-2222-4222-8222-222222222222',
  sku: 'CAF-001',
  name: 'Cafe 500 g',
  cost: Money.fromDecimal('1000.00'),
  price: Money.fromDecimal('1500.00'),
  stock: 5,
  ...overrides,
});

export const saleEntity = (overrides: Partial<SaleEntity> = {}): SaleEntity => ({
  id: '33333333-3333-4333-8333-333333333333',
  userId: actor.id,
  userName: actor.fullName,
  total: Money.fromDecimal('1500.00'),
  paymentMethod: 'CASH',
  note: 'mostrador',
  createdAt: new Date('2026-12-10T00:00:00.000Z'),
  updatedById: null,
  voided: false,
  refundCode: null,
  items: [
    {
      id: '44444444-4444-4444-8444-444444444444',
      productId: '22222222-2222-4222-8222-222222222222',
      productSku: 'CAF-001',
      productName: 'Cafe 500 g',
      quantity: 1,
      unitPrice: Money.fromDecimal('1500.00'),
      subtotal: Money.fromDecimal('1500.00'),
    },
  ],
  ...overrides,
});

export const saleSummary = (overrides: Partial<SaleSummary> = {}): SaleSummary => ({
  id: '33333333-3333-4333-8333-333333333333',
  userId: actor.id,
  userName: actor.fullName,
  total: Money.fromDecimal('1500.00'),
  paymentMethod: 'TRANSFER',
  itemsCount: 1,
  createdAt: new Date('2026-12-10T00:00:00.000Z'),
  voided: false,
  ...overrides,
});

export const createRefundRepo = () => ({
  voidSale: fn(null),
  list: fn({ data: [], total: 0, totalAmount: Money.zero() }),
  findById: fn(null),
  indicators: fn({ count: 0, totalAmount: Money.zero(), byPaymentMethod: [], series: [] }),
});

export type RefundRepositoryFake = ReturnType<typeof createRefundRepo>;

export const refundEntity = (overrides: Partial<RefundEntity> = {}): RefundEntity => ({
  id: '55555555-5555-4555-8555-555555555555',
  number: 1,
  saleId: '33333333-3333-4333-8333-333333333333',
  userId: actor.id,
  userName: actor.fullName,
  voidedById: actor.id,
  voidedByName: actor.fullName,
  total: Money.fromDecimal('1500.00'),
  paymentMethod: 'CASH',
  note: 'mostrador',
  reason: 'Cliente devuelve',
  saleCreatedAt: new Date('2026-12-10T00:00:00.000Z'),
  createdAt: new Date('2026-12-15T14:30:00.000Z'),
  items: [
    {
      id: '66666666-6666-4666-8666-666666666666',
      productId: '22222222-2222-4222-8222-222222222222',
      productSku: 'CAF-001',
      productName: 'Cafe 500 g',
      quantity: 1,
      unitPrice: Money.fromDecimal('1500.00'),
      subtotal: Money.fromDecimal('1500.00'),
    },
  ],
  ...overrides,
});

export const refundSummary = (overrides: Partial<RefundSummaryItem> = {}): RefundSummaryItem => ({
  id: '55555555-5555-4555-8555-555555555555',
  number: 1,
  saleId: '33333333-3333-4333-8333-333333333333',
  userId: actor.id,
  userName: actor.fullName,
  voidedByName: actor.fullName,
  total: Money.fromDecimal('1500.00'),
  paymentMethod: 'CASH',
  reason: 'Cliente devuelve',
  createdAt: new Date('2026-12-15T14:30:00.000Z'),
  itemsCount: 1,
  ...overrides,
});

export { Prisma };
