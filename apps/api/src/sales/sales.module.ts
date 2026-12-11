import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module';
import { SalesService } from './application/sales.service';
import { SALE_REPOSITORY } from './domain/sale.repository';
import { PrismaSaleRepository } from './infrastructure/prisma-sale.repository';
import { SalesController } from './sales.controller';

@Module({
  imports: [ProductsModule],
  controllers: [SalesController],
  providers: [SalesService, { provide: SALE_REPOSITORY, useClass: PrismaSaleRepository }],
})
export class SalesModule {}
