import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  NewProduct,
  ProductChanges,
  ProductEntity,
  ProductListQuery,
  ProductPage,
  SaleProduct,
} from '../domain/product.entity';
import { ProductRepository } from '../domain/product.repository';
import { toProductEntity, toSaleProduct } from './product.mapper';

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ProductListQuery): Promise<ProductPage> {
    let idFilter: Prisma.ProductWhereInput = {};

    if (query.lowStock === true) {
      const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM products WHERE is_active = true AND stock <= min_stock
      `;
      idFilter = { id: { in: rows.map((row) => row.id) } };
    }

    const where: Prisma.ProductWhereInput = {
      ...idFilter,
      ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
      ...(query.search
        ? {
            OR: [
              { sku: { contains: query.search, mode: 'insensitive' } },
              { name: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy,
      }),
    ]);

    return { data: rows.map(toProductEntity), total };
  }

  async findById(id: string): Promise<ProductEntity | null> {
    const product = await this.prisma.product.findUnique({ where: { id } });
    return product ? toProductEntity(product) : null;
  }

  async findBySku(sku: string): Promise<ProductEntity | null> {
    const product = await this.prisma.product.findUnique({ where: { sku } });
    return product ? toProductEntity(product) : null;
  }

  async findForSale(ids: string[]): Promise<SaleProduct[]> {
    const products = await this.prisma.product.findMany({
      where: { id: { in: ids }, isActive: true },
    });

    return products.map(toSaleProduct);
  }

  async create(data: NewProduct): Promise<ProductEntity> {
    const product = await this.prisma.product.create({
      data: {
        sku: data.sku,
        name: data.name,
        cost: new Prisma.Decimal(data.cost),
        price: new Prisma.Decimal(data.price),
        stock: data.stock,
        minStock: data.minStock,
        createdById: data.createdById,
      },
    });

    return toProductEntity(product);
  }

  async update(id: string, changes: ProductChanges): Promise<ProductEntity> {
    const product = await this.prisma.product.update({
      where: { id },
      data: {
        ...(changes.sku === undefined ? {} : { sku: changes.sku }),
        ...(changes.name === undefined ? {} : { name: changes.name }),
        ...(changes.cost === undefined ? {} : { cost: new Prisma.Decimal(changes.cost) }),
        ...(changes.price === undefined ? {} : { price: new Prisma.Decimal(changes.price) }),
        ...(changes.stock === undefined ? {} : { stock: changes.stock }),
        ...(changes.minStock === undefined ? {} : { minStock: changes.minStock }),
        ...(changes.isActive === undefined ? {} : { isActive: changes.isActive }),
        updatedById: changes.updatedById,
      },
    });

    return toProductEntity(product);
  }
}
