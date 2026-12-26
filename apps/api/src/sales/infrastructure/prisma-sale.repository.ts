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
import { toPaymentMethod, toSaleEntity, toSaleSummary } from './sale.mapper';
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
    const baseWhere: Prisma.SaleWhereInput = {
      refund: { is: null },
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.search
        ? {
            OR: [
              { user: { fullName: { contains: query.search, mode: 'insensitive' } } },
              { items: { some: { productName: { contains: query.search, mode: 'insensitive' } } } },
              { items: { some: { productSku: { contains: query.search, mode: 'insensitive' } } } },
            ],
          }
        : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {}),
    };
    const where: Prisma.SaleWhereInput = {
      ...baseWhere,
      ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
    };

    const [total, aggregate, rows, paymentRows] = await this.prisma.$transaction([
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
      this.prisma.sale.groupBy({
        by: ['paymentMethod'],
        where: baseWhere,
        _sum: { total: true },
        _count: { _all: true },
        orderBy: { paymentMethod: 'asc' },
      }),
    ]);

    return {
      data: rows.map(toSaleSummary),
      total,
      totalAmount: Money.fromDecimal((aggregate._sum.total ?? new Prisma.Decimal(0)).toFixed(2)),
      paymentTotals: paymentRows.map((row) => ({
        paymentMethod: toPaymentMethod(row.paymentMethod),
        count: row._count._all,
        amount: Money.fromDecimal((row._sum.total ?? new Prisma.Decimal(0)).toFixed(2)),
      })),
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

    const [aggregate, top, costRows, paymentRows, voided] = await this.prisma.$transaction([
      this.prisma.sale.aggregate({ where, _sum: { total: true }, _count: true }),
      this.prisma.saleItem.groupBy({
        by: ['productId'],
        where: { sale: where },
        _sum: { quantity: true, subtotal: true },
        orderBy: { _sum: { subtotal: 'desc' } },
        take: query.topLimit,
      }),
      this.prisma.$queryRaw<Array<{ cost: string }>>(Prisma.sql`
        SELECT COALESCE(SUM(si.unit_cost * si.quantity), 0)::text AS cost
        FROM sale_items si
        JOIN sales s ON s.id = si.sale_id
        WHERE s.created_at >= ${query.from} AND s.created_at <= ${query.to}
          AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.sale_id = s.id)
      `),
      this.prisma.$queryRaw<Array<{ method: string; count: number; amount: string }>>(Prisma.sql`
        SELECT s.payment_method::text AS method,
               COUNT(*)::int AS count,
               COALESCE(SUM(s.total), 0)::text AS amount
        FROM sales s
        WHERE s.created_at >= ${query.from} AND s.created_at <= ${query.to}
          AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.sale_id = s.id)
        GROUP BY s.payment_method
        ORDER BY s.payment_method
      `),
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

    const series = await this.prisma.$queryRaw<
      Array<{ date: string; count: number; amount: string; cost: string }>
    >(
      Prisma.sql`
        SELECT to_char(date_trunc(${query.groupBy}, s.created_at), 'YYYY-MM-DD') AS date,
               COUNT(*)::int AS count,
               COALESCE(SUM(s.total), 0)::text AS amount,
               COALESCE(SUM(item_cost.cost), 0)::text AS cost
        FROM sales s
        LEFT JOIN (
          SELECT si.sale_id, SUM(si.unit_cost * si.quantity) AS cost
          FROM sale_items si
          JOIN sales s2 ON s2.id = si.sale_id
          WHERE s2.created_at >= ${query.from} AND s2.created_at <= ${query.to}
          GROUP BY si.sale_id
        ) item_cost ON item_cost.sale_id = s.id
        WHERE s.created_at >= ${query.from} AND s.created_at <= ${query.to}
          AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.sale_id = s.id)
        GROUP BY 1
        ORDER BY 1
      `,
    );

    const count = typeof aggregate._count === 'number' ? aggregate._count : 0;
    const voidedCount = typeof voided._count === 'number' ? voided._count : 0;
    const totalAmount = Money.fromDecimal((aggregate._sum.total ?? new Prisma.Decimal(0)).toFixed(2));
    const costAmount = Money.fromDecimal(Number(costRows[0]?.cost ?? 0).toFixed(2));
    const profitAmount = totalAmount.subtract(costAmount);

    return {
      count,
      totalAmount,
      costAmount,
      profitAmount,
      voidedCount,
      voidedAmount: Money.fromDecimal((voided._sum.total ?? new Prisma.Decimal(0)).toFixed(2)),
      top: top.map((row) => ({
        productId: row.productId,
        name: names.get(row.productId) ?? '',
        quantity: row._sum.quantity ?? 0,
        amount: Money.fromDecimal((row._sum.subtotal ?? new Prisma.Decimal(0)).toFixed(2)),
      })),
      series: series.map((row) => {
        const amount = Money.fromDecimal(Number(row.amount).toFixed(2));
        const cost = Money.fromDecimal(Number(row.cost).toFixed(2));
        return {
          date: row.date,
          count: row.count,
          amount,
          cost,
          profit: amount.subtract(cost),
        };
      }),
      payments: paymentRows.map((row) => ({
        method: toPaymentMethod(row.method),
        count: row.count,
        amount: Money.fromDecimal(Number(row.amount).toFixed(2)),
      })),
    };
  }
}
