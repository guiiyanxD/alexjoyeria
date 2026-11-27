import {
  JewelQueryInput,
  PublicShowcaseQueryInput,
} from '@alex-joyeria/shared-schemas';
import {
  InventoryMovementEntity,
  MovementType,
} from '../../../domain/entities/inventory-movement.entity';

export interface JewelPersistenceRecord {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  categoryId: string;
  materialId: string;
  weightGrams: number;
  arrivalPrice: number;
  salePrice: number;
  profit: number;
  imagePath: string | null;
  isPublished: boolean;
  stock: number;
  minStockAlert: number | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateJewelPersistenceInput {
  id: string;
  branchId: string;
  inventoryId: string;
  movementId: string;
  sku: string;
  name: string;
  description: string | null;
  categoryId: string;
  materialId: string;
  weightGrams: number;
  arrivalPrice: number;
  salePrice: number;
  profit: number;
  isPublished?: boolean;
  initialStock: number;
  minStockAlert: number | null;
  createdById: string;
}

export interface UpdateJewelPersistenceInput {
  jewelId: string;
  branchId: string;
  sku?: string;
  name?: string;
  description?: string | null;
  categoryId?: string;
  materialId?: string;
  weightGrams?: number;
  arrivalPrice?: number;
  salePrice?: number;
  profit?: number;
  isPublished?: boolean;
  minStockAlert?: number | null;
}

export interface AdjustStockPersistenceInput {
  branchId: string;
  jewelId: string;
  userId: string;
  movementId: string;
  type: Exclude<MovementType, 'INITIAL_LOAD'>;
  quantityDelta: number;
  reason: string;
}

export interface PaginatedJewelRecords {
  items: JewelPersistenceRecord[];
  total: number;
}

export abstract class InventoryRepositoryPort {
  abstract findPaginated(
    branchId: string,
    query: JewelQueryInput,
    globalLowStockThreshold: number,
  ): Promise<PaginatedJewelRecords>;

  abstract findById(
    branchId: string,
    jewelId: string,
  ): Promise<JewelPersistenceRecord | null>;

  abstract existsActiveSku(sku: string, excludeJewelId?: string): Promise<boolean>;

  abstract generateNextSku(): Promise<string>;

  abstract createWithInitialStock(
    input: CreateJewelPersistenceInput,
  ): Promise<JewelPersistenceRecord>;

  abstract updateJewel(
    input: UpdateJewelPersistenceInput,
  ): Promise<JewelPersistenceRecord>;

  abstract updateImagePath(
    branchId: string,
    jewelId: string,
    imagePath: string | null,
  ): Promise<JewelPersistenceRecord>;

  abstract adjustStockTransactional(
    input: AdjustStockPersistenceInput,
  ): Promise<{
    jewel: JewelPersistenceRecord;
    movement: InventoryMovementEntity;
  }>;

  abstract listMovements(
    branchId: string,
    jewelId: string,
  ): Promise<InventoryMovementEntity[]>;

  abstract softDelete(jewelId: string): Promise<boolean>;

  abstract bulkUpdatePublicationStatus(
    ids: string[],
    isPublished: boolean,
  ): Promise<number>;

  abstract findPublicShowcase(
    branchId: string,
    query: PublicShowcaseQueryInput,
  ): Promise<PaginatedJewelRecords>;
}
