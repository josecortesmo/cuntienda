import {
  NewProduct,
  ProductChanges,
  ProductEntity,
  ProductListQuery,
  ProductPage,
  SaleProduct,
} from './product.entity';

export interface ProductRepository {
  list(query: ProductListQuery): Promise<ProductPage>;
  findById(id: string): Promise<ProductEntity | null>;
  findBySku(sku: string): Promise<ProductEntity | null>;
  findForSale(ids: string[]): Promise<SaleProduct[]>;
  create(data: NewProduct): Promise<ProductEntity>;
  update(id: string, changes: ProductChanges): Promise<ProductEntity>;
}

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');
