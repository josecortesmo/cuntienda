import { Module } from '@nestjs/common';
import { AuditPort, AUDIT_PORT } from '../audit/domain/audit.port';
import { ProductRepository, PRODUCT_REPOSITORY } from '../products/domain/product.repository';
import { ProductsModule } from '../products/products.module';
import { SalesService } from './application/sales.service';
import { SaleRepository, SALE_REPOSITORY } from './domain/sale.repository';
import { PrismaSaleRepository } from './infrastructure/prisma-sale.repository';
import { SalesController } from './sales.controller';

@Module({
  imports: [ProductsModule],
  controllers: [SalesController],
  providers: [
    {
      provide: SalesService,
      useFactory: (sales: SaleRepository, products: ProductRepository, audit: AuditPort) =>
        new SalesService(sales, products, audit),
      inject: [SALE_REPOSITORY, PRODUCT_REPOSITORY, AUDIT_PORT],
    },
    { provide: SALE_REPOSITORY, useClass: PrismaSaleRepository },
  ],
})
export class SalesModule {}
