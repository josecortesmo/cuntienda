import { Prisma, Role } from '@prisma/client';
import type { PrismaService } from '../../src/prisma/prisma.service';
import type { AuthUser } from '../../src/common/auth.decorators';
import type { ProductEntity, SaleProduct } from '../../src/products/domain/product.entity';
import type { SaleEntity, SaleSummary } from '../../src/sales/domain/sale.entity';
import type { UserEntity, UserWithSecret } from '../../src/users/domain/user.entity';
export declare const fn: (value?: unknown) => import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
export declare const createPrisma: () => {
    $connect: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
    $disconnect: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
    $queryRaw: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
    $transaction: import("jest-mock").Mock<(arg: unknown) => Promise<unknown>>;
    user: {
        findUnique: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        findMany: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        count: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        create: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        update: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
    };
    product: {
        findUnique: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        findMany: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        count: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        create: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        update: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        updateMany: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
    };
    sale: {
        create: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        findUnique: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        findMany: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        count: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
        aggregate: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
    };
    saleItem: {
        groupBy: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
    };
    auditLog: {
        create: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
    };
};
export type PrismaMock = ReturnType<typeof createPrisma>;
export declare const asPrisma: (mock: PrismaMock) => PrismaService;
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
export declare const createUserRepo: () => UserRepositoryFake;
export interface ProductRepositoryFake {
    list: ReturnType<typeof fn>;
    findById: ReturnType<typeof fn>;
    findBySku: ReturnType<typeof fn>;
    findForSale: ReturnType<typeof fn>;
    create: ReturnType<typeof fn>;
    update: ReturnType<typeof fn>;
}
export declare const createProductRepo: () => ProductRepositoryFake;
export interface SaleRepositoryFake {
    create: ReturnType<typeof fn>;
    list: ReturnType<typeof fn>;
    findById: ReturnType<typeof fn>;
    indicators: ReturnType<typeof fn>;
}
export declare const createSaleRepo: () => SaleRepositoryFake;
export declare const createTokenIssuer: () => {
    issue: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
};
export declare const createAudit: () => {
    log: import("jest-mock").Mock<import("jest-mock").UnknownFunction>;
};
export declare const actor: AuthUser;
export declare const userEntity: (overrides?: Partial<UserEntity>) => UserEntity;
export declare const userSecret: (overrides?: Partial<UserWithSecret>) => UserWithSecret;
export declare const productEntity: (overrides?: Partial<ProductEntity>) => ProductEntity;
export declare const saleProduct: (overrides?: Partial<SaleProduct>) => SaleProduct;
export declare const saleEntity: (overrides?: Partial<SaleEntity>) => SaleEntity;
export declare const saleSummary: (overrides?: Partial<SaleSummary>) => SaleSummary;
export { Prisma, Role };
