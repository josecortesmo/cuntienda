import {
  RefundEntity,
  RefundIndicatorQuery,
  RefundIndicatorResult,
  RefundListQuery,
  RefundListResult,
  VoidSaleInput,
} from './refund.entity';

export interface RefundRepository {
  voidSale(input: VoidSaleInput): Promise<RefundEntity>;
  list(query: RefundListQuery): Promise<RefundListResult>;
  findById(id: string): Promise<RefundEntity | null>;
  indicators(query: RefundIndicatorQuery): Promise<RefundIndicatorResult>;
}

export const REFUND_REPOSITORY = Symbol('REFUND_REPOSITORY');
