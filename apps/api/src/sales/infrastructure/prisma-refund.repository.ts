import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../common/domain/errors';
import { Money } from '../../common/domain/money';
import { PrismaService } from '../../prisma/prisma.service';
import {
  RefundEntity,
  RefundIndicatorQuery,
  RefundIndicatorResult,
  RefundListQuery,
  RefundListResult,
  VoidSaleInput,
} from '../domain/refund.entity';
import { RefundRepository } from '../domain/refund.repository';
import { toPaymentBreakdown, toRefundEntity, toRefundSummary } from './refund.mapper';

@Injectable()
export class PrismaRefundRepository implements RefundRepository {
  constructor(private readonly prisma: PrismaService) {}

  async voidSale(input: VoidSaleInput): Promise<RefundEntity> {
    const created = await this.prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({
        where: { id: input.saleId },
        include: { items: true },
      });

      if (!sale) throw new NotFoundError('Venta no encontrada');

      const existing = await tx.refund.findUnique({ where: { saleId: input.saleId } });
      if (existing) throw new ConflictError('La venta ya fue anulada');

      for (const item of sale.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      try {
        return await tx.refund.create({
          data: {
            saleId: sale.id,
            userId: sale.userId,
            voidedById: input.voidedById,
            total: sale.total,
            paymentMethod: sale.paymentMethod,
            note: sale.note,
            reason: input.reason,
            saleCreatedAt: sale.createdAt,
            items: {
              create: sale.items.map((item) => ({
                productId: item.productId,
                productSku: item.productSku,
                productName: item.productName,
                quantity: item.quantity,
                unitCost: item.unitCost,
                unitPrice: item.unitPrice,
                subtotal: item.subtotal,
              })),
            },
          },
          include: {
            items: true,
            user: { select: { fullName: true } },
            voidedBy: { select: { fullName: true } },
          },
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictError('La venta ya fue anulada');
        }
        throw error;
      }
    });

    return toRefundEntity(created);
  }

  async list(query: RefundListQuery): Promise<RefundListResult> {
    const where: Prisma.RefundWhereInput =
      query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {};

    const [total, aggregate, rows] = await this.prisma.$transaction([
      this.prisma.refund.count({ where }),
      this.prisma.refund.aggregate({ where, _sum: { total: true } }),
      this.prisma.refund.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { fullName: true } },
          voidedBy: { select: { fullName: true } },
          _count: { select: { items: true } },
        },
      }),
    ]);

    return {
      data: rows.map(toRefundSummary),
      total,
      totalAmount: Money.fromDecimal((aggregate._sum.total ?? new Prisma.Decimal(0)).toFixed(2)),
    };
  }

  async findById(id: string): Promise<RefundEntity | null> {
    const refund = await this.prisma.refund.findUnique({
      where: { id },
      include: {
        items: true,
        user: { select: { fullName: true } },
        voidedBy: { select: { fullName: true } },
      },
    });

    return refund ? toRefundEntity(refund) : null;
  }

  async indicators(query: RefundIndicatorQuery): Promise<RefundIndicatorResult> {
    const period = { gte: query.from, lte: query.to };
    const where: Prisma.RefundWhereInput = { createdAt: period };

    const [aggregate, byMethod] = await this.prisma.$transaction([
      this.prisma.refund.aggregate({ where, _sum: { total: true }, _count: true }),
      this.prisma.refund.groupBy({
        by: ['paymentMethod'],
        where,
        _count: true,
        _sum: { total: true },
        orderBy: { paymentMethod: 'asc' },
      }),
    ]);

    const series = await this.prisma.$queryRaw<Array<{ date: string; count: number; amount: string }>>(
      Prisma.sql`
        SELECT to_char(date_trunc(${query.groupBy}, created_at), 'YYYY-MM-DD') AS date,
               COUNT(*)::int AS count,
               COALESCE(SUM(total), 0)::text AS amount
        FROM refunds
        WHERE created_at >= ${query.from} AND created_at <= ${query.to}
        GROUP BY 1
        ORDER BY 1
      `,
    );

    const count = typeof aggregate._count === 'number' ? aggregate._count : 0;

    return {
      count,
      totalAmount: Money.fromDecimal((aggregate._sum.total ?? new Prisma.Decimal(0)).toFixed(2)),
      byPaymentMethod: byMethod.map((row) => {
        const rowCount = typeof row._count === 'number' ? row._count : 0;
        return toPaymentBreakdown(
          row.paymentMethod,
          rowCount,
          (row._sum.total ?? new Prisma.Decimal(0)).toFixed(2),
        );
      }),
      series: series.map((row) => ({
        date: row.date,
        count: row.count,
        amount: Money.fromDecimal(Number(row.amount).toFixed(2)),
      })),
    };
  }
}
