import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { AUDIT_PORT, AuditPort } from '../../audit/domain/audit.port';
import { Money } from '../../common/domain/money';
import { PRODUCT_REPOSITORY, ProductRepository } from '../../products/domain/product.repository';
import { CreateSaleDto, IndicatorsQueryDto, QuerySalesDto } from '../sales.dto';
import {
  InsufficientStockError,
  PaymentMethodValue,
  SaleEntity,
} from '../domain/sale.entity';
import { SALE_REPOSITORY, SaleRepository } from '../domain/sale.repository';

@Injectable()
export class SalesService {
  constructor(
    @Inject(SALE_REPOSITORY) private readonly sales: SaleRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(AUDIT_PORT) private readonly audit: AuditPort,
  ) {}

  async create(dto: CreateSaleDto, userId: string) {
    const consolidated = new Map<string, number>();
    for (const item of dto.items) {
      consolidated.set(item.productId, (consolidated.get(item.productId) ?? 0) + item.quantity);
    }
    if (consolidated.size !== dto.items.length) {
      throw new ConflictException('Un producto no puede repetirse en la misma venta');
    }

    const catalog = await this.products.findForSale([...consolidated.keys()]);
    if (catalog.length !== consolidated.size) {
      throw new NotFoundException('Producto inexistente o inactivo');
    }

    let total = Money.zero();
    const items = catalog.map((product) => {
      const quantity = consolidated.get(product.id) ?? 0;
      const subtotal = product.price.multiply(quantity);
      total = total.add(subtotal);

      return {
        productId: product.id,
        productSku: product.sku,
        productName: product.name,
        quantity,
        unitCost: product.cost,
        unitPrice: product.price,
        subtotal,
      };
    });

    const paymentMethod = (dto.paymentMethod ?? 'CASH') as unknown as PaymentMethodValue;

    let sale: SaleEntity;
    try {
      sale = await this.sales.create({
        userId,
        note: dto.note,
        paymentMethod,
        total,
        items,
      });
    } catch (error) {
      if (error instanceof InsufficientStockError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }

    await this.audit.log(userId, 'SALE', 'SALE', sale.id, {
      total: sale.total.format(),
      items: sale.items.length,
      paymentMethod: sale.paymentMethod,
    });

    return this.present(sale);
  }

  async list(query: QuerySalesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const result = await this.sales.list({
      page,
      limit,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      userId: query.userId,
    });

    return {
      data: result.data.map((sale) => ({
        id: sale.id,
        userId: sale.userId,
        userName: sale.userName,
        total: sale.total.format(),
        paymentMethod: sale.paymentMethod,
        itemsCount: sale.itemsCount,
        createdAt: sale.createdAt,
      })),
      meta: { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) },
      totals: { count: result.total, amount: result.totalAmount.format() },
    };
  }

  async findOne(id: string) {
    const sale = await this.sales.findById(id);
    if (!sale) throw new NotFoundException('Venta no encontrada');
    return this.present(sale);
  }

  async indicators(query: IndicatorsQueryDto) {
    const from = query.from ? new Date(query.from) : this.daysAgo(30);
    const to = query.to ? new Date(query.to) : new Date();

    const result = await this.sales.indicators({
      from,
      to,
      groupBy: query.groupBy ?? 'day',
      topLimit: query.topLimit ?? 5,
    });

    return {
      from,
      to,
      salesCount: result.count,
      totalAmount: result.totalAmount.format(),
      averageTicket: result.totalAmount.divide(result.count).format(),
      topProducts: result.top.map((row) => ({
        productId: row.productId,
        name: row.name,
        quantity: row.quantity,
        amount: row.amount.format(),
      })),
      series: result.series.map((row) => ({
        date: row.date,
        salesCount: row.count,
        amount: row.amount.format(),
      })),
    };
  }

  private present(sale: SaleEntity) {
    return {
      id: sale.id,
      userId: sale.userId,
      userName: sale.userName,
      total: sale.total.format(),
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


