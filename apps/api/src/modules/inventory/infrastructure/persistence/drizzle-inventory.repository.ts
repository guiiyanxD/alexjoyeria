import { Injectable } from '@nestjs/common';
import {
  JewelQueryInput,
  PublicShowcaseQueryInput,
} from '@alex-joyeria/shared-schemas';
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  ne,
  or,
  SQL,
  sql,
} from 'drizzle-orm';
import {
  NotFoundDomainException,
  UnprocessableDomainException,
} from '../../../../common/domain/domain.exception';
import { DrizzleService } from '../../../../infrastructure/database/drizzle.service';
import {
  branchInventory,
  inventoryMovements,
  InventoryMovementRow,
  jewels,
  JewelRow,
} from '../../../../infrastructure/database/schema';
import {
  AdjustStockPersistenceInput,
  CreateJewelPersistenceInput,
  InventoryRepositoryPort,
  JewelPersistenceRecord,
  PaginatedJewelRecords,
  UpdateJewelPersistenceInput,
} from '../../application/ports/out/inventory-repository.port';
import {
  InventoryMovementEntity,
  MovementType,
} from '../../domain/entities/inventory-movement.entity';

function mapJoinedRecord(
  jewel: JewelRow,
  inventory: { stock: number; minStockAlert: number | null } | null,
): JewelPersistenceRecord {
  return {
    id: jewel.id,
    sku: jewel.sku,
    name: jewel.name,
    description: jewel.description,
    categoryId: jewel.categoryId,
    materialId: jewel.materialId,
    weightGrams: Number(jewel.weightGrams),
    arrivalPrice: Number(jewel.arrivalPrice),
    salePrice: Number(jewel.salePrice),
    profit: Number(jewel.profit),
    imagePath: jewel.imagePath,
    isPublished: jewel.isPublished,
    stock: inventory?.stock ?? 0,
    minStockAlert: inventory?.minStockAlert ?? null,
    createdById: jewel.createdById,
    createdAt: jewel.createdAt,
    updatedAt: jewel.updatedAt,
    deletedAt: jewel.deletedAt,
  };
}

function mapMovementRow(row: InventoryMovementRow): InventoryMovementEntity {
  return new InventoryMovementEntity({
    id: row.id,
    branchId: row.branchId,
    jewelId: row.jewelId,
    userId: row.userId,
    type: row.type as MovementType,
    quantityDelta: row.quantityDelta,
    previousStock: row.previousStock,
    newStock: row.newStock,
    reason: row.reason,
    createdAt: row.createdAt,
  });
}

@Injectable()
export class DrizzleInventoryRepository extends InventoryRepositoryPort {
  constructor(private readonly drizzle: DrizzleService) {
    super();
  }

  async findPaginated(
    branchId: string,
    query: JewelQueryInput,
    globalLowStockThreshold: number,
  ): Promise<PaginatedJewelRecords> {
    const conditions: SQL[] = [isNull(jewels.deletedAt)];

    if (query.search) {
      const pattern = `%${query.search}%`;
      const searchCond = or(
        ilike(jewels.name, pattern),
        ilike(jewels.sku, pattern),
      );
      if (searchCond) {
        conditions.push(searchCond);
      }
    }

    if (query.categoryId) {
      conditions.push(eq(jewels.categoryId, query.categoryId));
    }
    if (query.materialId) {
      conditions.push(eq(jewels.materialId, query.materialId));
    }

    if (query.publicationStatus === 'PUBLISHED') {
      conditions.push(eq(jewels.isPublished, true));
    } else if (query.publicationStatus === 'DRAFT') {
      conditions.push(eq(jewels.isPublished, false));
    }

    if (query.stockStatus === 'OUT_OF_STOCK') {
      conditions.push(sql`COALESCE(${branchInventory.stock}, 0) <= 0`);
    } else if (query.stockStatus === 'LOW_STOCK') {
      conditions.push(
        sql`COALESCE(${branchInventory.stock}, 0) > 0 AND COALESCE(${branchInventory.stock}, 0) <= COALESCE(${branchInventory.minStockAlert}, ${globalLowStockThreshold})`,
      );
    } else if (query.stockStatus === 'IN_STOCK') {
      conditions.push(
        sql`COALESCE(${branchInventory.stock}, 0) > COALESCE(${branchInventory.minStockAlert}, ${globalLowStockThreshold})`,
      );
    }

    const whereClause = and(...conditions);
    const offset = (query.page - 1) * query.limit;
    const orderByExpressions: Record<JewelQueryInput['sortBy'], SQL[]> = {
      newest: [desc(jewels.createdAt)],
      stock_asc: [
        sql`COALESCE(${branchInventory.stock}, 0) ASC`,
        desc(jewels.createdAt),
      ],
      name_asc: [asc(jewels.name), desc(jewels.createdAt)],
      sale_price_desc: [desc(jewels.salePrice), desc(jewels.createdAt)],
      sale_price_asc: [asc(jewels.salePrice), desc(jewels.createdAt)],
    };

    const [rows, totalResult] = await Promise.all([
      this.drizzle.db
        .select({
          jewel: jewels,
          stock: branchInventory.stock,
          minStockAlert: branchInventory.minStockAlert,
        })
        .from(jewels)
        .leftJoin(
          branchInventory,
          and(
            eq(branchInventory.jewelId, jewels.id),
            eq(branchInventory.branchId, branchId),
          ),
        )
        .where(whereClause)
        .orderBy(...orderByExpressions[query.sortBy])
        .limit(query.limit)
        .offset(offset),
      this.drizzle.db
        .select({ total: count() })
        .from(jewels)
        .leftJoin(
          branchInventory,
          and(
            eq(branchInventory.jewelId, jewels.id),
            eq(branchInventory.branchId, branchId),
          ),
        )
        .where(whereClause),
    ]);

    return {
      items: rows.map((row) =>
        mapJoinedRecord(row.jewel, {
          stock: row.stock ?? 0,
          minStockAlert: row.minStockAlert ?? null,
        }),
      ),
      total: Number(totalResult[0]?.total ?? 0),
    };
  }

  async findById(
    branchId: string,
    jewelId: string,
  ): Promise<JewelPersistenceRecord | null> {
    const [row] = await this.drizzle.db
      .select({
        jewel: jewels,
        stock: branchInventory.stock,
        minStockAlert: branchInventory.minStockAlert,
      })
      .from(jewels)
      .leftJoin(
        branchInventory,
        and(
          eq(branchInventory.jewelId, jewels.id),
          eq(branchInventory.branchId, branchId),
        ),
      )
      .where(and(eq(jewels.id, jewelId), isNull(jewels.deletedAt)))
      .limit(1);

    if (!row) {
      return null;
    }

    return mapJoinedRecord(row.jewel, {
      stock: row.stock ?? 0,
      minStockAlert: row.minStockAlert ?? null,
    });
  }

  async existsActiveSku(
    sku: string,
    excludeJewelId?: string,
  ): Promise<boolean> {
    const normalized = sku.trim().toUpperCase();
    const baseConditions: SQL[] = [
      sql`UPPER(${jewels.sku}) = ${normalized}`,
      isNull(jewels.deletedAt),
    ];
    if (excludeJewelId) {
      baseConditions.push(ne(jewels.id, excludeJewelId));
    }

    const [row] = await this.drizzle.db
      .select({ id: jewels.id })
      .from(jewels)
      .where(and(...baseConditions))
      .limit(1);

    return Boolean(row);
  }

  async generateNextSku(): Promise<string> {
    const result = await this.drizzle.db.execute<{ max_seq: number | null }>(
      sql`SELECT COALESCE(MAX(CAST(SUBSTRING(sku FROM 5) AS INTEGER)), 0) AS max_seq FROM jewels WHERE sku ~ '^JOY-[0-9]+$'`,
    );
    const maxSeq = Number(result.rows[0]?.max_seq ?? 0);
    return `JOY-${String(maxSeq + 1).padStart(4, '0')}`;
  }

  async createWithInitialStock(
    input: CreateJewelPersistenceInput,
  ): Promise<JewelPersistenceRecord> {
    return this.drizzle.runInTransaction(async (tx) => {
      const [createdJewel] = await tx
        .insert(jewels)
        .values({
          id: input.id,
          sku: input.sku,
          name: input.name,
          description: input.description,
          categoryId: input.categoryId,
          materialId: input.materialId,
          weightGrams: input.weightGrams.toFixed(3),
          arrivalPrice: input.arrivalPrice.toFixed(2),
          salePrice: input.salePrice.toFixed(2),
          profit: input.profit.toFixed(2),
          imagePath: null,
          isPublished: input.isPublished ?? true,
          createdById: input.createdById,
        })
        .returning();

      if (!createdJewel) {
        throw new Error('Failed to create jewel');
      }

      const [createdInventory] = await tx
        .insert(branchInventory)
        .values({
          id: input.inventoryId,
          branchId: input.branchId,
          jewelId: createdJewel.id,
          stock: input.initialStock,
          minStockAlert: input.minStockAlert,
        })
        .returning();

      if (input.initialStock > 0) {
        await tx.insert(inventoryMovements).values({
          id: input.movementId,
          branchId: input.branchId,
          jewelId: createdJewel.id,
          userId: input.createdById,
          type: 'INITIAL_LOAD',
          quantityDelta: input.initialStock,
          previousStock: 0,
          newStock: input.initialStock,
          reason: 'Carga inicial de inventario',
        });
      }

      return mapJoinedRecord(createdJewel, {
        stock: createdInventory?.stock ?? input.initialStock,
        minStockAlert: createdInventory?.minStockAlert ?? input.minStockAlert,
      });
    });
  }

  async updateJewel(
    input: UpdateJewelPersistenceInput,
  ): Promise<JewelPersistenceRecord> {
    await this.drizzle.runInTransaction(async (tx) => {
      const jewelUpdates: Partial<typeof jewels.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (input.sku !== undefined) jewelUpdates.sku = input.sku;
      if (input.name !== undefined) jewelUpdates.name = input.name;
      if (input.description !== undefined)
        jewelUpdates.description = input.description;
      if (input.categoryId !== undefined)
        jewelUpdates.categoryId = input.categoryId;
      if (input.materialId !== undefined)
        jewelUpdates.materialId = input.materialId;
      if (input.weightGrams !== undefined)
        jewelUpdates.weightGrams = input.weightGrams.toFixed(3);
      if (input.arrivalPrice !== undefined)
        jewelUpdates.arrivalPrice = input.arrivalPrice.toFixed(2);
      if (input.salePrice !== undefined)
        jewelUpdates.salePrice = input.salePrice.toFixed(2);
      if (input.profit !== undefined)
        jewelUpdates.profit = input.profit.toFixed(2);
      if (input.isPublished !== undefined)
        jewelUpdates.isPublished = input.isPublished;

      const [updatedJewel] = await tx
        .update(jewels)
        .set(jewelUpdates)
        .where(and(eq(jewels.id, input.jewelId), isNull(jewels.deletedAt)))
        .returning();

      if (!updatedJewel) {
        throw new NotFoundDomainException('Joya no encontrada');
      }

      if (input.minStockAlert !== undefined) {
        await tx
          .update(branchInventory)
          .set({
            minStockAlert: input.minStockAlert,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(branchInventory.branchId, input.branchId),
              eq(branchInventory.jewelId, input.jewelId),
            ),
          );
      }
    });

    const refreshed = await this.findById(input.branchId, input.jewelId);
    if (!refreshed) {
      throw new NotFoundDomainException('Joya no encontrada');
    }
    return refreshed;
  }

  async updateImagePath(
    branchId: string,
    jewelId: string,
    imagePath: string | null,
  ): Promise<JewelPersistenceRecord> {
    const [updated] = await this.drizzle.db
      .update(jewels)
      .set({
        imagePath,
        updatedAt: new Date(),
      })
      .where(and(eq(jewels.id, jewelId), isNull(jewels.deletedAt)))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('Joya no encontrada');
    }

    const refreshed = await this.findById(branchId, jewelId);
    if (!refreshed) {
      throw new NotFoundDomainException('Joya no encontrada');
    }
    return refreshed;
  }

  async adjustStockTransactional(input: AdjustStockPersistenceInput): Promise<{
    jewel: JewelPersistenceRecord;
    movement: InventoryMovementEntity;
  }> {
    const movement = await this.drizzle.runInTransaction(async (tx) => {
      const [activeJewel] = await tx
        .select({ id: jewels.id })
        .from(jewels)
        .where(and(eq(jewels.id, input.jewelId), isNull(jewels.deletedAt)))
        .limit(1);

      if (!activeJewel) {
        throw new NotFoundDomainException('Joya no encontrada');
      }

      const [invRow] = await tx
        .select()
        .from(branchInventory)
        .where(
          and(
            eq(branchInventory.branchId, input.branchId),
            eq(branchInventory.jewelId, input.jewelId),
          ),
        )
        .for('update')
        .limit(1);

      if (!invRow) {
        throw new NotFoundDomainException(
          'Registro de stock en sucursal no encontrado',
        );
      }

      const previousStock = invRow.stock;
      const newStock = previousStock + input.quantityDelta;
      if (newStock < 0) {
        throw new UnprocessableDomainException(
          'No hay stock suficiente para realizar esta salida',
          'INSUFFICIENT_STOCK',
        );
      }

      await tx
        .update(branchInventory)
        .set({
          stock: newStock,
          updatedAt: new Date(),
        })
        .where(eq(branchInventory.id, invRow.id));

      const [insertedMovement] = await tx
        .insert(inventoryMovements)
        .values({
          id: input.movementId,
          branchId: input.branchId,
          jewelId: input.jewelId,
          userId: input.userId,
          type: input.type,
          quantityDelta: input.quantityDelta,
          previousStock,
          newStock,
          reason: input.reason,
        })
        .returning();

      if (!insertedMovement) {
        throw new Error('Failed to record inventory movement');
      }

      return mapMovementRow(insertedMovement);
    });

    const refreshedJewel = await this.findById(input.branchId, input.jewelId);
    if (!refreshedJewel) {
      throw new NotFoundDomainException('Joya no encontrada');
    }

    return {
      jewel: refreshedJewel,
      movement,
    };
  }

  async listMovements(
    branchId: string,
    jewelId: string,
  ): Promise<InventoryMovementEntity[]> {
    const rows = await this.drizzle.db
      .select()
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.branchId, branchId),
          eq(inventoryMovements.jewelId, jewelId),
        ),
      )
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(100);

    return rows.map(mapMovementRow);
  }

  async softDelete(jewelId: string): Promise<boolean> {
    const [updated] = await this.drizzle.db
      .update(jewels)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(jewels.id, jewelId), isNull(jewels.deletedAt)))
      .returning({ id: jewels.id });

    return Boolean(updated);
  }

  async bulkUpdatePublicationStatus(
    ids: string[],
    isPublished: boolean,
  ): Promise<number> {
    if (ids.length === 0) {
      return 0;
    }

    const updated = await this.drizzle.db
      .update(jewels)
      .set({
        isPublished,
        updatedAt: new Date(),
      })
      .where(and(inArray(jewels.id, ids), isNull(jewels.deletedAt)))
      .returning({ id: jewels.id });

    return updated.length;
  }

  async findPublicShowcase(
    branchId: string,
    query: PublicShowcaseQueryInput,
  ): Promise<PaginatedJewelRecords> {
    const conditions: SQL[] = [
      isNull(jewels.deletedAt),
      eq(jewels.isPublished, true),
      sql`COALESCE(${branchInventory.stock}, 0) > 0`,
    ];

    if (query.search) {
      const pattern = `%${query.search}%`;
      const searchCond = or(
        ilike(jewels.name, pattern),
        ilike(jewels.sku, pattern),
      );
      if (searchCond) {
        conditions.push(searchCond);
      }
    }

    if (query.categoryId) {
      conditions.push(eq(jewels.categoryId, query.categoryId));
    }
    if (query.materialId) {
      conditions.push(eq(jewels.materialId, query.materialId));
    }

    const whereClause = and(...conditions);
    const offset = (query.page - 1) * query.limit;
    const orderByExpressions: Record<
      PublicShowcaseQueryInput['sortBy'],
      SQL[]
    > = {
      newest: [desc(jewels.createdAt)],
      name_asc: [asc(jewels.name), desc(jewels.createdAt)],
      sale_price_desc: [desc(jewels.salePrice), desc(jewels.createdAt)],
      sale_price_asc: [asc(jewels.salePrice), desc(jewels.createdAt)],
    };

    const [rows, totalResult] = await Promise.all([
      this.drizzle.db
        .select({
          jewel: jewels,
          stock: branchInventory.stock,
          minStockAlert: branchInventory.minStockAlert,
        })
        .from(jewels)
        .innerJoin(
          branchInventory,
          and(
            eq(branchInventory.jewelId, jewels.id),
            eq(branchInventory.branchId, branchId),
          ),
        )
        .where(whereClause)
        .orderBy(...orderByExpressions[query.sortBy])
        .limit(query.limit)
        .offset(offset),
      this.drizzle.db
        .select({ total: count() })
        .from(jewels)
        .innerJoin(
          branchInventory,
          and(
            eq(branchInventory.jewelId, jewels.id),
            eq(branchInventory.branchId, branchId),
          ),
        )
        .where(whereClause),
    ]);

    return {
      items: rows.map((row) =>
        mapJoinedRecord(row.jewel, {
          stock: row.stock ?? 0,
          minStockAlert: row.minStockAlert ?? null,
        }),
      ),
      total: Number(totalResult[0]?.total ?? 0),
    };
  }
}
