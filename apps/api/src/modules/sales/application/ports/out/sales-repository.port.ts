import { SaleQueryInput } from '@alex-joyeria/shared-schemas';
import {
  ReservedJewelSnapshot,
  ReserveSaleStockItem,
} from '../../../../inventory/application/ports/in/inventory-sale-stock.port';
import { SaleEntity } from '../../../domain/entities/sale.entity';

export interface ExecuteSaleTransactionalInput {
  branchId: string;
  sellerId: string;
  idempotencyKey: string;
  items: ReserveSaleStockItem[];
  buildSale: (params: {
    saleId: string;
    saleNumber: string;
    snapshots: ReservedJewelSnapshot[];
  }) => SaleEntity;
}

export interface VoidSaleTransactionalInput {
  branchId: string;
  saleId: string;
  voidedById: string;
  reason: string;
}

export abstract class SalesRepositoryPort {
  abstract findById(branchId: string, saleId: string): Promise<SaleEntity | null>;
  abstract findByIdempotencyKey(
    branchId: string,
    idempotencyKey: string,
  ): Promise<SaleEntity | null>;
  abstract findPaginated(
    branchId: string,
    query: SaleQueryInput & { restrictedSellerId?: string },
  ): Promise<{ items: SaleEntity[]; total: number }>;
  abstract executeSaleTransactional(
    input: ExecuteSaleTransactionalInput,
  ): Promise<{ sale: SaleEntity; replayed: boolean }>;
  abstract voidSaleTransactional(
    input: VoidSaleTransactionalInput,
  ): Promise<SaleEntity>;
}
