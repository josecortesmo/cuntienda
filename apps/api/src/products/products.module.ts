import { Module } from '@nestjs/common';
import { AuditPort, AUDIT_PORT } from '../audit/domain/audit.port';
import { ProductsService } from './application/products.service';
import { ProductRepository, PRODUCT_REPOSITORY } from './domain/product.repository';
import { PrismaProductRepository } from './infrastructure/prisma-product.repository';
import { ProductsController } from './products.controller';

@Module({
  controllers: [ProductsController],
  providers: [
    {
      provide: ProductsService,
      useFactory: (products: ProductRepository, audit: AuditPort) => new ProductsService(products, audit),
      inject: [PRODUCT_REPOSITORY, AUDIT_PORT],
    },
    { provide: PRODUCT_REPOSITORY, useClass: PrismaProductRepository },
  ],
  exports: [PRODUCT_REPOSITORY],
})
export class ProductsModule {}
