import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntity, PaymentMethod, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto, IndicatorsQueryDto, QuerySalesDto } from './sales.dto';

const money = (value: Prisma.Decimal): string => value.toFixed(2);

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreateSaleDto, userId: string) {
    const consolidated = new Map<string, number>();
    for (const item of dto.items) {
      consolidated.set(item.productId, (consolidated.get(item.productId) ?? 0) + item.quantity);
    }
    if (consolidated.size !== dto.items.length) {
      throw new ConflictException('Un producto no puede repetirse en la misma venta');
    }

    const sale = await this.prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: [...consolidated.keys()] }, isActive: true },
      });

      if (products.length !== consolidated.size) {
        throw new NotFoundException('Producto inexistente o inactivo');
      }

      const items: Array<{
        productId: string;
        productSku: string;
        productName: string;
        quantity: number;
        unitCost: Prisma.Decimal;
        unitPrice: Prisma.Decimal;
        subtotal: Prisma.Decimal;
      }> = [];
      let total = new Prisma.Decimal(0);

      for (const product of products) {
        const quantity = consolidated.get(product.id)!;

        const updated = await tx.product.updateMany({
          where: { id: product.id, isActive: true, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (updated.count === 0) {
          throw new ConflictException(`Stock insuficiente para ${product.name}`);
        }

        const subtotal = product.price.mul(quantity);
        total = total.add(subtotal);
        items.push({
          productId: product.id,
          productSku: product.sku,
          productName: product.name,
          quantity,
          unitCost: product.cost,
          unitPrice: product.price,
          subtotal,
        });
      }

      return tx.sale.create({
        data: { userId, note: dto.note, total, paymentMethod: dto.paymentMethod, items: { create: items } },
        include: { items: true, user: { select: { fullName: true } } },
      });
    });

    await this.audit.log(userId, AuditAction.SALE, AuditEntity.SALE, sale.id, {
      total: money(sale.total),
      items: sale.items.length,
      paymentMethod: sale.paymentMethod,
    });

    return this.presentSale(sale);
  }

  async list(query: QuerySalesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.SaleWhereInput = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...this.range(query.from, query.to),
    };

    const [total, aggregate, rows] = await this.prisma.$transaction([
      this.prisma.sale.count({ where }),
      this.prisma.sale.aggregate({ where, _sum: { total: true } }),
      this.prisma.sale.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { fullName: true } },
          _count: { select: { items: true } },
        },
      }),
    ]);

    return {
      data: rows.map((row) => ({
        id: row.id,
        userId: row.userId,
        userName: row.user.fullName,
        total: money(row.total),
        paymentMethod: row.paymentMethod,
        itemsCount: row._count.items,
        createdAt: row.createdAt,
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      totals: {
        count: total,
        amount: money(aggregate._sum.total ?? new Prisma.Decimal(0)),
      },
    };
  }

  async findOne(id: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: { items: true, user: { select: { fullName: true } } },
    });
    if (!sale) throw new NotFoundException('Venta no encontrada');
    return this.presentSale(sale);
  }

  async indicators(query: IndicatorsQueryDto) {
    const from = query.from ? new Date(query.from) : this.daysAgo(30);
    const to = query.to ? new Date(query.to) : new Date();
    const where: Prisma.SaleWhereInput = { createdAt: { gte: from, lte: to } };
    const topLimit = query.topLimit ?? 5;

    const [aggregate, top] = await this.prisma.$transaction([
      this.prisma.sale.aggregate({ where, _sum: { total: true }, _count: true }),
      this.prisma.saleItem.groupBy({
        by: ['productId'],
        where: { sale: where },
        _sum: { quantity: true, subtotal: true },
        orderBy: { _sum: { subtotal: 'desc' } },
        take: topLimit,
      }),
    ]);

    const products = await this.prisma.product.findMany({
      where: { id: { in: top.map((row) => row.productId) } },
      select: { id: true, name: true },
    });
    const names = new Map(products.map((product) => [product.id, product.name]));

    const series = await this.prisma.$queryRaw<
      Array<{ date: string; count: number; amount: string }>
    >(Prisma.sql`
      SELECT to_char(date_trunc(${query.groupBy ?? 'day'}, created_at), 'YYYY-MM-DD') AS date,
             COUNT(*)::int AS count,
             COALESCE(SUM(total), 0)::text AS amount
      FROM sales
      WHERE created_at >= ${from} AND created_at <= ${to}
      GROUP BY 1
      ORDER BY 1
    `);

    const count = aggregate._count;
    const total = aggregate._sum.total ?? new Prisma.Decimal(0);

    return {
      from,
      to,
      salesCount: count,
      totalAmount: money(total),
      averageTicket: money(count === 0 ? new Prisma.Decimal(0) : total.div(count)),
      topProducts: top.map((row) => ({
        productId: row.productId,
        name: names.get(row.productId) ?? '',
        quantity: row._sum.quantity ?? 0,
        amount: money(row._sum.subtotal ?? new Prisma.Decimal(0)),
      })),
      series: series.map((row) => ({
        date: row.date,
        salesCount: row.count,
        amount: Number(row.amount).toFixed(2),
      })),
    };
  }

  private presentSale(sale: {
    id: string;
    userId: string;
    total: Prisma.Decimal;
    paymentMethod: PaymentMethod;
    note: string | null;
    createdAt: Date;
    updatedById: string | null;
    user?: { fullName: string };
    items: Array<{
      id: string;
      productId: string;
      productSku: string;
      productName: string;
      quantity: number;
      unitPrice: Prisma.Decimal;
      subtotal: Prisma.Decimal;
    }>;
  }) {
    return {
      id: sale.id,
      userId: sale.userId,
      userName: sale.user?.fullName,
      total: money(sale.total),
      paymentMethod: sale.paymentMethod,
      note: sale.note,
      createdAt: sale.createdAt,
      updatedById: sale.updatedById,
      items: sale.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productSku: item.productSku,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: money(item.unitPrice),
        subtotal: money(item.subtotal),
      })),
    };
  }

  private range(from?: string, to?: string): Prisma.SaleWhereInput {
    if (!from && !to) return {};
    return {
      createdAt: {
        ...(from ? { gte: new Date(from) } : {}),
        ...(to ? { lte: new Date(to) } : {}),
      },
    };
  }

  private daysAgo(days: number): Date {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
  }
}
