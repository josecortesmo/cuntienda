import { Injectable } from '@nestjs/common';
import { PaymentMethod, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  IndicatorQuery,
  IndicatorResult,
  InsufficientStockError,
  NewSale,
  SaleEntity,
  SaleListQuery,
  SaleListResult,
} from '../domain/sale.entity';
import { SaleRepository } from '../domain/sale.repository';
import { toSaleEntity, toSaleSummary } from './sale.mapper';
import { Money } from '../../common/domain/money';

@Injectable()
export class PrismaSaleRepository implements SaleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(sale: NewSale): Promise<SaleEntity> {
    const created = await this.prisma.$transaction(async (tx) => {
      for (const item of sale.items) {
        const updated = await tx.product.updateMany({
          where: { id: item.productId, isActive: true, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });

        if (updated.count === 0) {
          throw new InsufficientStockError(item.productName);
        }
      }

      return tx.sale.create({
        data: {
          userId: sale.userId,
          note: sale.note,
          total: new Prisma.Decimal(sale.total.format()),
          paymentMethod: sale.paymentMethod as PaymentMethod,
          items: {
            create: sale.items.map((item) => ({
              productId: item.productId,
              productSku: item.productSku,
              productName: item.productName,
              quantity: item.quantity,
              unitCost: new Prisma.Decimal(item.unitCost.format()),
              unitPrice: new Prisma.Decimal(item.unitPrice.format()),
              subtotal: new Prisma.Decimal(item.subtotal.format()),
            })),
          },
        },
        include: { items: true, user: { select: { fullName: true } } },
      });
    });

    return toSaleEntity(created);
  }

  async list(query: SaleListQuery): Promise<SaleListResult> {
    const where: Prisma.SaleWhereInput = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {}),
    };

    const [total, aggregate, rows] = await this.prisma.$transaction([
      this.prisma.sale.count({ where }),
      this.prisma.sale.aggregate({ where, _sum: { total: true } }),
      this.prisma.sale.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { fullName: true } },
          refund: { select: { number: true } },
          _count: { select: { items: true } },
        },
      }),
    ]);

    return {
      data: rows.map(toSaleSummary),
      total,
      totalAmount: Money.fromDecimal((aggregate._sum.total ?? new Prisma.Decimal(0)).toFixed(2)),
    };
  }

  async findById(id: string): Promise<SaleEntity | null> {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: true,
        user: { select: { fullName: true } },
        refund: { select: { number: true } },
      },
    });

    return sale ? toSaleEntity(sale) : null;
  }

  async indicators(query: IndicatorQuery): Promise<IndicatorResult> {
    const period = { gte: query.from, lte: query.to };
    const where: Prisma.SaleWhereInput = { createdAt: period, refund: { is: null } };

    const [aggregate, top, voided] = await this.prisma.$transaction([
      this.prisma.sale.aggregate({ where, _sum: { total: true }, _count: true }),
      this.prisma.saleItem.groupBy({
        by: ['productId'],
        where: { sale: where },
        _sum: { quantity: true, subtotal: true },
        orderBy: { _sum: { subtotal: 'desc' } },
        take: query.topLimit,
      }),
      this.prisma.refund.aggregate({
        where: { createdAt: period },
        _sum: { total: true },
        _count: true,
      }),
    ]);

    const products = await this.prisma.product.findMany({
      where: { id: { in: top.map((row) => row.productId) } },
      select: { id: true, name: true },
    });
    const names = new Map(products.map((product) => [product.id, product.name]));

    const series = await this.prisma.$queryRaw<Array<{ date: string; count: number; amount: string }>>(
      Prisma.sql`
        SELECT to_char(date_trunc(${query.groupBy}, created_at), 'YYYY-MM-DD') AS date,
               COUNT(*)::int AS count,
               COALESCE(SUM(total), 0)::text AS amount
        FROM sales
        WHERE created_at >= ${query.from} AND created_at <= ${query.to}
          AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.sale_id = sales.id)
        GROUP BY 1
        ORDER BY 1
      `,
    );

    const count = typeof aggregate._count === 'number' ? aggregate._count : 0;
    const voidedCount = typeof voided._count === 'number' ? voided._count : 0;

    return {
      count,
      totalAmount: Money.fromDecimal((aggregate._sum.total ?? new Prisma.Decimal(0)).toFixed(2)),
      top: top.map((row) => ({
        productId: row.productId,
        name: names.get(row.productId) ?? '',
        quantity: row._sum.quantity ?? 0,
        amount: Money.fromDecimal((row._sum.subtotal ?? new Prisma.Decimal(0)).toFixed(2)),
      })),
      series: series.map((row) => ({
        date: row.date,
        count: row.count,
        amount: Money.fromDecimal(Number(row.amount).toFixed(2)),
      })),
      voidedCount,
      voidedAmount: Money.fromDecimal((voided._sum.total ?? new Prisma.Decimal(0)).toFixed(2)),
    };
  }
}
