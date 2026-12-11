"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Role = exports.Prisma = exports.saleSummary = exports.saleEntity = exports.saleProduct = exports.productEntity = exports.userSecret = exports.userEntity = exports.actor = exports.createAudit = exports.createTokenIssuer = exports.createSaleRepo = exports.createProductRepo = exports.createUserRepo = exports.asPrisma = exports.createPrisma = exports.fn = void 0;
const globals_1 = require("@jest/globals");
const client_1 = require("@prisma/client");
Object.defineProperty(exports, "Prisma", { enumerable: true, get: function () { return client_1.Prisma; } });
Object.defineProperty(exports, "Role", { enumerable: true, get: function () { return client_1.Role; } });
const money_1 = require("../../src/common/domain/money");
const fn = (value) => {
    const mock = globals_1.jest.fn();
    mock.mockResolvedValue(value);
    return mock;
};
exports.fn = fn;
const createPrisma = () => {
    const mock = {
        $connect: (0, exports.fn)(),
        $disconnect: (0, exports.fn)(),
        $queryRaw: (0, exports.fn)([]),
        $transaction: globals_1.jest.fn((arg) => {
            if (Array.isArray(arg))
                return Promise.all(arg);
            return arg(mock);
        }),
        user: { findUnique: (0, exports.fn)(null), findMany: (0, exports.fn)([]), count: (0, exports.fn)(0), create: (0, exports.fn)({}), update: (0, exports.fn)({}) },
        product: {
            findUnique: (0, exports.fn)(null),
            findMany: (0, exports.fn)([]),
            count: (0, exports.fn)(0),
            create: (0, exports.fn)({}),
            update: (0, exports.fn)({}),
            updateMany: (0, exports.fn)({ count: 1 }),
        },
        sale: {
            create: (0, exports.fn)({}),
            findUnique: (0, exports.fn)(null),
            findMany: (0, exports.fn)([]),
            count: (0, exports.fn)(0),
            aggregate: (0, exports.fn)({ _sum: { total: null }, _count: 0 }),
        },
        saleItem: { groupBy: (0, exports.fn)([]) },
        auditLog: { create: (0, exports.fn)({}) },
    };
    return mock;
};
exports.createPrisma = createPrisma;
const asPrisma = (mock) => mock;
exports.asPrisma = asPrisma;
const createUserRepo = () => ({
    findByEmail: (0, exports.fn)(null),
    findById: (0, exports.fn)(null),
    findSecretById: (0, exports.fn)(null),
    isAdmin: (0, exports.fn)(false),
    countActiveAdminsExcluding: (0, exports.fn)(0),
    list: (0, exports.fn)({ data: [], total: 0 }),
    create: (0, exports.fn)(null),
    update: (0, exports.fn)(null),
});
exports.createUserRepo = createUserRepo;
const createProductRepo = () => ({
    list: (0, exports.fn)({ data: [], total: 0 }),
    findById: (0, exports.fn)(null),
    findBySku: (0, exports.fn)(null),
    findForSale: (0, exports.fn)([]),
    create: (0, exports.fn)(null),
    update: (0, exports.fn)(null),
});
exports.createProductRepo = createProductRepo;
const createSaleRepo = () => ({
    create: (0, exports.fn)(null),
    list: (0, exports.fn)({ data: [], total: 0, totalAmount: money_1.Money.zero() }),
    findById: (0, exports.fn)(null),
    indicators: (0, exports.fn)({ count: 0, totalAmount: money_1.Money.zero(), top: [], series: [] }),
});
exports.createSaleRepo = createSaleRepo;
const createTokenIssuer = () => ({ issue: (0, exports.fn)('token-de-prueba') });
exports.createTokenIssuer = createTokenIssuer;
const createAudit = () => ({ log: (0, exports.fn)(undefined) });
exports.createAudit = createAudit;
exports.actor = {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'admin@cuntienda.local',
    role: client_1.Role.ADMIN,
    fullName: 'Administrador',
};
const userEntity = (overrides = {}) => ({
    id: exports.actor.id,
    email: exports.actor.email,
    fullName: exports.actor.fullName,
    role: 'ADMIN',
    isActive: true,
    createdById: null,
    updatedById: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
});
exports.userEntity = userEntity;
const userSecret = (overrides = {}) => ({
    ...(0, exports.userEntity)(),
    passwordHash: 'hash',
    ...overrides,
});
exports.userSecret = userSecret;
const productEntity = (overrides = {}) => ({
    id: '22222222-2222-4222-8222-222222222222',
    sku: 'CAF-001',
    name: 'Cafe 500 g',
    cost: money_1.Money.fromDecimal('1000.00'),
    price: money_1.Money.fromDecimal('1500.00'),
    stock: 5,
    minStock: 2,
    isActive: true,
    createdById: exports.actor.id,
    updatedById: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    lowStock: false,
    ...overrides,
});
exports.productEntity = productEntity;
const saleProduct = (overrides = {}) => ({
    id: '22222222-2222-4222-8222-222222222222',
    sku: 'CAF-001',
    name: 'Cafe 500 g',
    cost: money_1.Money.fromDecimal('1000.00'),
    price: money_1.Money.fromDecimal('1500.00'),
    stock: 5,
    ...overrides,
});
exports.saleProduct = saleProduct;
const saleEntity = (overrides = {}) => ({
    id: '33333333-3333-4333-8333-333333333333',
    userId: exports.actor.id,
    userName: exports.actor.fullName,
    total: money_1.Money.fromDecimal('1500.00'),
    paymentMethod: 'CASH',
    note: 'mostrador',
    createdAt: new Date('2026-12-10T00:00:00.000Z'),
    updatedById: null,
    items: [
        {
            id: '44444444-4444-4444-8444-444444444444',
            productId: '22222222-2222-4222-8222-222222222222',
            productSku: 'CAF-001',
            productName: 'Cafe 500 g',
            quantity: 1,
            unitPrice: money_1.Money.fromDecimal('1500.00'),
            subtotal: money_1.Money.fromDecimal('1500.00'),
        },
    ],
    ...overrides,
});
exports.saleEntity = saleEntity;
const saleSummary = (overrides = {}) => ({
    id: '33333333-3333-4333-8333-333333333333',
    userId: exports.actor.id,
    userName: exports.actor.fullName,
    total: money_1.Money.fromDecimal('1500.00'),
    paymentMethod: 'TRANSFER',
    itemsCount: 1,
    createdAt: new Date('2026-12-10T00:00:00.000Z'),
    ...overrides,
});
exports.saleSummary = saleSummary;
//# sourceMappingURL=fixtures.js.map