import { Product } from '@prisma/client';
import { Money } from '../../common/domain/money';
import { ProductEntity, SaleProduct } from '../domain/product.entity';

export const toProductEntity = (product: Product): ProductEntity => ({
  id: product.id,
  sku: product.sku,
  name: product.name,
  cost: Money.fromDecimal(product.cost.toFixed(2)),
  price: Money.fromDecimal(product.price.toFixed(2)),
  stock: product.stock,
  minStock: product.minStock,
  isActive: product.isActive,
  createdById: product.createdById,
  updatedById: product.updatedById,
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  lowStock: product.stock <= product.minStock,
});

export const toSaleProduct = (product: Product): SaleProduct => ({
  id: product.id,
  sku: product.sku,
  name: product.name,
  cost: Money.fromDecimal(product.cost.toFixed(2)),
  price: Money.fromDecimal(product.price.toFixed(2)),
  stock: product.stock,
});
