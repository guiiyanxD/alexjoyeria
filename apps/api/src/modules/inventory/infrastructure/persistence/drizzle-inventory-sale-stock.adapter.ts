import { Injectable } from '@nestjs/common';
import {
  and,
  eq,
  isNull,
} from 'drizzle-orm';
import {
  ConflictDomainException,
  NotFoundDomainException,
} from '../../../../common/domain/domain.exception';
import { generateUuidV7 } from '../../../../common/domain/uuid';
import { AppTransaction } from '../../../../infrastructure/database/drizzle.service';
import {
  branchInventory,
  inventoryMovements,
  jewels,
} from '../../../../infrastructure/database/schema';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import {
  InventorySaleStockPort,
  ReservedJewelSnapshot,
  ReserveSaleStockItem,
  RestoreVoidedStockItem,
} from '../../application/ports/in/inventory-sale-stock.port';

@Injectable()
export class DrizzleInventorySaleStockAdapter extends InventorySaleStockPort {
  constructor(private readonly catalogLookup: CatalogLookupPort) {
    super();
  }

  async reserveStockForSaleInTx(input: {
    txContext: unknown;
    branchId: string;
    userId: string;
    saleNumber: string;
    items: ReserveSaleStockItem[];
  }): Promise<ReservedJewelSnapshot[]> {
    const tx = input.txContext as AppTransaction;
    const sortedItems = [...input.items].sort((a, b) =>
      a.jewelId.localeCompare(b.jewelId),
    );
    const catalogNames = await this.catalogLookup.getNamesMaps();
    const snapshots: ReservedJewelSnapshot[] = [];

    for (const item of sortedItems) {
      const [jewelRow] = await tx
        .select({
          id: jewels.id,
          sku: jewels.sku,
          name: jewels.name,
          categoryId: jewels.categoryId,
          materialId: jewels.materialId,
          weightGrams: jewels.weightGrams,
          arrivalPrice: jewels.arrivalPrice,
          salePrice: jewels.salePrice,
        })
        .from(jewels)
        .where(and(eq(jewels.id, item.jewelId), isNull(jewels.deletedAt)))
        .limit(1);

      if (!jewelRow) {
        throw new NotFoundDomainException(
          'Una de las joyas seleccionadas ya no existe o fue retirada del inventario',
          'JEWEL_NOT_FOUND',
        );
      }

      const [invRow] = await tx
        .select()
        .from(branchInventory)
        .where(
          and(
            eq(branchInventory.branchId, input.branchId),
            eq(branchInventory.jewelId, item.jewelId),
          ),
        )
        .for('update')
        .limit(1);

      const available = invRow?.stock ?? 0;
      if (!invRow || available < item.quantity) {
        throw new ConflictDomainException(
          `Stock insuficiente para ${jewelRow.name} (${jewelRow.sku}): disponible ${available}, solicitado ${item.quantity}`,
          'INSUFFICIENT_STOCK',
        );
      }

      const previousStock = invRow.stock;
      const newStock = previousStock - item.quantity;

      await tx
        .update(branchInventory)
        .set({
          stock: newStock,
          updatedAt: new Date(),
        })
        .where(eq(branchInventory.id, invRow.id));

      await tx.insert(inventoryMovements).values({
        id: generateUuidV7(),
        branchId: input.branchId,
        jewelId: item.jewelId,
        userId: input.userId,
        type: 'SALE',
        quantityDelta: -item.quantity,
        previousStock,
        newStock,
        reason: `Venta ${input.saleNumber}`,
      });

      snapshots.push({
        jewelId: jewelRow.id,
        sku: jewelRow.sku,
        name: jewelRow.name,
        categoryName:
          catalogNames.categories.get(jewelRow.categoryId) ?? 'Categoría',
        materialName:
          catalogNames.materials.get(jewelRow.materialId) ?? 'Material',
        weightGrams: Number(jewelRow.weightGrams),
        arrivalPrice: Number(jewelRow.arrivalPrice),
        salePrice: Number(jewelRow.salePrice),
        previousStock,
        newStock,
      });
    }

    return snapshots;
  }

  async restoreStockForVoidedSaleInTx(input: {
    txContext: unknown;
    branchId: string;
    userId: string;
    saleNumber: string;
    reason: string;
    items: RestoreVoidedStockItem[];
  }): Promise<void> {
    const tx = input.txContext as AppTransaction;
    const sortedItems = [...input.items].sort((a, b) =>
      a.jewelId.localeCompare(b.jewelId),
    );

    for (const item of sortedItems) {
      const [invRow] = await tx
        .select()
        .from(branchInventory)
        .where(
          and(
            eq(branchInventory.branchId, input.branchId),
            eq(branchInventory.jewelId, item.jewelId),
          ),
        )
        .for('update')
        .limit(1);

      if (!invRow) {
        throw new NotFoundDomainException(
          'Registro de inventario en sucursal no encontrado al anular la venta',
        );
      }

      const previousStock = invRow.stock;
      const newStock = previousStock + item.quantity;

      await tx
        .update(branchInventory)
        .set({
          stock: newStock,
          updatedAt: new Date(),
        })
        .where(eq(branchInventory.id, invRow.id));

      await tx.insert(inventoryMovements).values({
        id: generateUuidV7(),
        branchId: input.branchId,
        jewelId: item.jewelId,
        userId: input.userId,
        type: 'SALE_VOID',
        quantityDelta: item.quantity,
        previousStock,
        newStock,
        reason: `Anulación ${input.saleNumber}: ${input.reason}`.slice(0, 240),
      });
    }
  }
}
