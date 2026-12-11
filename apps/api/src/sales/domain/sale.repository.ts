import {
  IndicatorQuery,
  IndicatorResult,
  NewSale,
  SaleEntity,
  SaleListQuery,
  SaleListResult,
} from './sale.entity';

export interface SaleRepository {
  create(sale: NewSale): Promise<SaleEntity>;
  list(query: SaleListQuery): Promise<SaleListResult>;
  findById(id: string): Promise<SaleEntity | null>;
  indicators(query: IndicatorQuery): Promise<IndicatorResult>;
}

export const SALE_REPOSITORY = Symbol('SALE_REPOSITORY');
