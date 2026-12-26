import { Module } from '@nestjs/common';
import { AuditPort, AUDIT_PORT } from '../audit/domain/audit.port';
import { ProductRepository, PRODUCT_REPOSITORY } from '../products/domain/product.repository';
import { ProductsModule } from '../products/products.module';
import { RefundsService } from './application/refunds.service';
import { SalesService } from './application/sales.service';
import { RefundRepository, REFUND_REPOSITORY } from './domain/refund.repository';
import { SaleRepository, SALE_REPOSITORY } from './domain/sale.repository';
import { PrismaRefundRepository } from './infrastructure/prisma-refund.repository';
import { PrismaSaleRepository } from './infrastructure/prisma-sale.repository';
import { RefundsController } from './refunds.controller';
import { SalesController } from './sales.controller';

@Module({
  imports: [ProductsModule],
  controllers: [SalesController, RefundsController],
  providers: [
    {
      provide: SalesService,
      useFactory: (sales: SaleRepository, products: ProductRepository, audit: AuditPort) =>
        new SalesService(sales, products, audit),
      inject: [SALE_REPOSITORY, PRODUCT_REPOSITORY, AUDIT_PORT],
    },
    {
      provide: RefundsService,
      useFactory: (refunds: RefundRepository, audit: AuditPort) => new RefundsService(refunds, audit),
      inject: [REFUND_REPOSITORY, AUDIT_PORT],
    },
    { provide: SALE_REPOSITORY, useClass: PrismaSaleRepository },
    { provide: REFUND_REPOSITORY, useClass: PrismaRefundRepository },
  ],
})
export class SalesModule {}
