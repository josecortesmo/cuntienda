import { AuditPort } from '../../audit/domain/audit.port';
import { NotFoundError } from '../../common/domain/errors';
import { RefundEntity } from '../domain/refund.entity';
import { RefundRepository } from '../domain/refund.repository';
import { RefundIndicatorsQueryDto, QueryRefundsDto, VoidSaleDto } from '../sales.dto';
import { formatRefundCode } from '../domain/refund.entity';

export class RefundsService {
  constructor(
    private readonly refunds: RefundRepository,
    private readonly audit: AuditPort,
  ) {}

  async voidSale(saleId: string, dto: VoidSaleDto, actorId: string) {
    const refund = await this.refunds.voidSale({
      saleId,
      voidedById: actorId,
      reason: dto.reason ?? null,
    });

    await this.audit.log(actorId, 'VOID', 'SALE', refund.id, {
      saleId: refund.saleId,
      number: refund.number,
      total: refund.total.format(),
      paymentMethod: refund.paymentMethod,
      items: refund.items.length,
    });

    return this.present(refund);
  }

  async list(query: QueryRefundsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const result = await this.refunds.list({
      page,
      limit,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
    });

    return {
      data: result.data.map((refund) => ({
        id: refund.id,
        number: refund.number,
        code: formatRefundCode(refund.number),
        saleId: refund.saleId,
        userId: refund.userId,
        userName: refund.userName,
        voidedByName: refund.voidedByName,
        total: refund.total.format(),
        paymentMethod: refund.paymentMethod,
        reason: refund.reason,
        createdAt: refund.createdAt,
        itemsCount: refund.itemsCount,
      })),
      meta: { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) },
      totals: { count: result.total, amount: result.totalAmount.format() },
    };
  }

  async findOne(id: string) {
    const refund = await this.refunds.findById(id);
    if (!refund) throw new NotFoundError('Devolucion no encontrada');
    return this.present(refund);
  }

  async indicators(query: RefundIndicatorsQueryDto) {
    const to = query.to ? new Date(query.to) : new Date();
    const from = query.from ? new Date(query.from) : this.daysAgo(30);

    const result = await this.refunds.indicators({
      from,
      to,
      groupBy: query.groupBy ?? 'day',
    });

    return {
      from,
      to,
      refundsCount: result.count,
      totalAmount: result.totalAmount.format(),
      averageAmount: result.totalAmount.divide(result.count).format(),
      byPaymentMethod: result.byPaymentMethod.map((row) => ({
        paymentMethod: row.paymentMethod,
        count: row.count,
        amount: row.amount.format(),
      })),
      series: result.series.map((row) => ({
        date: row.date,
        refundsCount: row.count,
        amount: row.amount.format(),
      })),
    };
  }

  private present(refund: RefundEntity) {
    return {
      id: refund.id,
      number: refund.number,
      code: formatRefundCode(refund.number),
      saleId: refund.saleId,
      userId: refund.userId,
      userName: refund.userName,
      voidedById: refund.voidedById,
      voidedByName: refund.voidedByName,
      total: refund.total.format(),
      paymentMethod: refund.paymentMethod,
      note: refund.note,
      reason: refund.reason,
      saleCreatedAt: refund.saleCreatedAt,
      createdAt: refund.createdAt,
      itemsCount: refund.items.length,
      items: refund.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productSku: item.productSku,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice.format(),
        subtotal: item.subtotal.format(),
      })),
    };
  }

  private daysAgo(days: number): Date {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
  }
}
