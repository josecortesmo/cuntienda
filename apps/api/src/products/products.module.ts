import { Module } from '@nestjs/common';
import { ProductsService } from './application/products.service';
import { PRODUCT_REPOSITORY } from './domain/product.repository';
import { PrismaProductRepository } from './infrastructure/prisma-product.repository';
import { ProductsController } from './products.controller';

@Module({
  controllers: [ProductsController],
  providers: [ProductsService, { provide: PRODUCT_REPOSITORY, useClass: PrismaProductRepository }],
  exports: [PRODUCT_REPOSITORY],
})
export class ProductsModule {}
