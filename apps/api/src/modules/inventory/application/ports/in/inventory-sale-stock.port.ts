export interface ReserveSaleStockItem {
  jewelId: string;
  quantity: number;
}

export interface ReservedJewelSnapshot {
  jewelId: string;
  sku: string;
  name: string;
  categoryName: string;
  materialName: string;
  weightGrams: number;
  arrivalPrice: number;
  salePrice: number;
  previousStock: number;
  newStock: number;
}

export interface RestoreVoidedStockItem {
  jewelId: string;
  quantity: number;
}

export abstract class InventorySaleStockPort {
  abstract reserveStockForSaleInTx(input: {
    txContext: unknown;
    branchId: string;
    userId: string;
    saleNumber: string;
    items: ReserveSaleStockItem[];
  }): Promise<ReservedJewelSnapshot[]>;

  abstract restoreStockForVoidedSaleInTx(input: {
    txContext: unknown;
    branchId: string;
    userId: string;
    saleNumber: string;
    reason: string;
    items: RestoreVoidedStockItem[];
  }): Promise<void>;
}
