import { Injectable } from '@nestjs/common';
import { SaleQueryInput } from '@alex-joyeria/shared-schemas';
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  SQL,
  sql,
} from 'drizzle-orm';
import {
  ConflictDomainException,
  NotFoundDomainException,
} from '../../../../common/domain/domain.exception';
import { generateUuidV7 } from '../../../../common/domain/uuid';
import { DrizzleService } from '../../../../infrastructure/database/drizzle.service';
import {
  SaleItemRow,
  saleItems,
  SaleRow,
  sales,
} from '../../../../infrastructure/database/schema';
import { InventorySaleStockPort } from '../../../inventory/application/ports/in/inventory-sale-stock.port';
import {
  ExecuteSaleTransactionalInput,
  SalesRepositoryPort,
  VoidSaleTransactionalInput,
} from '../../application/ports/out/sales-repository.port';
import { SaleItemEntity } from '../../domain/entities/sale-item.entity';
import { SaleEntity } from '../../domain/entities/sale.entity';
import { DomainPaymentCurrency } from '../../domain/strategies/currency-conversion.strategy';
import { DomainPaymentMethod } from '../../domain/strategies/payment-method.strategy';

function mapSaleItemRow(row: SaleItemRow): SaleItemEntity {
  return new SaleItemEntity({
    id: row.id,
    saleId: row.saleId,
    jewelId: row.jewelId,
    jewelSku: row.jewelSku,
    jewelName: row.jewelName,
    categoryName: row.categoryName,
    materialName: row.materialName,
    weightGrams: Number(row.weightGrams),
    quantity: row.quantity,
    officialUnitPrice: Number(row.officialUnitPrice),
    unitDiscount: Number(row.unitDiscount),
    unitPrice: Number(row.unitPrice),
    unitArrivalPrice: Number(row.unitArrivalPrice),
    lineTotal: Number(row.lineTotal),
    lineProfit: Number(row.lineProfit),
  });
}

function mapSaleRow(row: SaleRow, items: SaleItemRow[]): SaleEntity {
  return new SaleEntity({
    id: row.id,
    branchId: row.branchId,
    sellerId: row.sellerId,
    sellerName: 'Personal de tienda',
    saleNumber: row.saleNumber,
    idempotencyKey: row.idempotencyKey,
    status: row.status as 'COMPLETED' | 'VOIDED',
    isCasualCustomer: row.isCasualCustomer,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    paymentMethod: row.paymentMethod as DomainPaymentMethod,
    paymentCurrency: row.paymentCurrency as DomainPaymentCurrency,
    exchangeRate: row.exchangeRate !== null ? Number(row.exchangeRate) : null,
    subtotalAmount: Number(row.subtotalAmount),
    discountTotalAmount: Number(row.discountTotalAmount),
    totalAmount: Number(row.totalAmount),
    totalArrivalCost: Number(row.totalArrivalCost),
    totalProfit: Number(row.totalProfit),
    paidTotalAmount: Number(row.paidTotalAmount),
    amountTendered: Number(row.amountTendered),
    changeAmount: Number(row.changeAmount),
    voidedAt: row.voidedAt,
    voidedById: row.voidedById,
    voidedByName: null,
    voidReason: row.voidReason,
    createdAt: row.createdAt,
    items: items.map(mapSaleItemRow),
  });
}

function isUniqueConstraintError(
  error: unknown,
  constraintName: string,
): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const pgError = error as { code?: string; constraint?: string };
  return (
    pgError.code === '23505' &&
    (!pgError.constraint || pgError.constraint === constraintName)
  );
}

@Injectable()
export class DrizzleSalesRepository extends SalesRepositoryPort {
  constructor(
    private readonly drizzle: DrizzleService,
    private readonly inventorySaleStock: InventorySaleStockPort,
  ) {
    super();
  }

  async findById(
    branchId: string,
    saleId: string,
  ): Promise<SaleEntity | null> {
    const [saleRow] = await this.drizzle.db
      .select()
      .from(sales)
      .where(and(eq(sales.branchId, branchId), eq(sales.id, saleId)))
      .limit(1);

    if (!saleRow) {
      return null;
    }

    const items = await this.drizzle.db
      .select()
      .from(saleItems)
      .where(eq(saleItems.saleId, saleRow.id));

    return mapSaleRow(saleRow, items);
  }

  async findByIdempotencyKey(
    branchId: string,
    idempotencyKey: string,
  ): Promise<SaleEntity | null> {
    const [saleRow] = await this.drizzle.db
      .select()
      .from(sales)
      .where(
        and(
          eq(sales.branchId, branchId),
          eq(sales.idempotencyKey, idempotencyKey),
        ),
      )
      .limit(1);

    if (!saleRow) {
      return null;
    }

    const items = await this.drizzle.db
      .select()
      .from(saleItems)
      .where(eq(saleItems.saleId, saleRow.id));

    return mapSaleRow(saleRow, items);
  }

  async findPaginated(
    branchId: string,
    query: SaleQueryInput & { restrictedSellerId?: string },
  ): Promise<{ items: SaleEntity[]; total: number }> {
    const conditions: SQL[] = [eq(sales.branchId, branchId)];

    if (query.restrictedSellerId) {
      conditions.push(eq(sales.sellerId, query.restrictedSellerId));
    } else if (query.sellerId) {
      conditions.push(eq(sales.sellerId, query.sellerId));
    }

    if (query.status !== 'ALL') {
      conditions.push(eq(sales.status, query.status));
    }

    if (query.search && query.search.trim().length > 0) {
      const term = `%${query.search.trim()}%`;
      const searchCond = or(
        ilike(sales.saleNumber, term),
        ilike(sales.customerName, term),
      );
      if (searchCond) {
        conditions.push(searchCond);
      }
    }

    const whereClause = and(...conditions);

    const [totalRow] = await this.drizzle.db
      .select({ total: count() })
      .from(sales)
      .where(whereClause);

    const saleRows = await this.drizzle.db
      .select()
      .from(sales)
      .where(whereClause)
      .orderBy(desc(sales.createdAt))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);

    if (saleRows.length === 0) {
      return { items: [], total: Number(totalRow?.total ?? 0) };
    }

    const saleIds = saleRows.map((row) => row.id);
    const allItems = await this.drizzle.db
      .select()
      .from(saleItems)
      .where(inArray(saleItems.saleId, saleIds));

    const itemsBySaleId = new Map<string, SaleItemRow[]>();
    for (const item of allItems) {
      const list = itemsBySaleId.get(item.saleId) ?? [];
      list.push(item);
      itemsBySaleId.set(item.saleId, list);
    }

    return {
      items: saleRows.map((row) =>
        mapSaleRow(row, itemsBySaleId.get(row.id) ?? []),
      ),
      total: Number(totalRow?.total ?? 0),
    };
  }

  async executeSaleTransactional(
    input: ExecuteSaleTransactionalInput,
  ): Promise<{ sale: SaleEntity; replayed: boolean }> {
    try {
      return await this.drizzle.runInTransaction(async (tx) => {
        // Serialize identical idempotencyKey retries so concurrent double-clicks replay cleanly without false stock conflicts
        await tx.execute(
          sql`SELECT pg_advisory_xact_lock(hashtextextended(${input.idempotencyKey}, 0))`,
        );

        const [alreadyCommitted] = await tx
          .select()
          .from(sales)
          .where(
            and(
              eq(sales.branchId, input.branchId),
              eq(sales.idempotencyKey, input.idempotencyKey),
            ),
          )
          .limit(1);

        if (alreadyCommitted) {
          if (alreadyCommitted.sellerId !== input.sellerId) {
            throw new ConflictDomainException(
              'La clave de idempotencia pertenece a otra operación',
              'IDEMPOTENCY_KEY_CONFLICT',
            );
          }
          const committedItems = await tx
            .select()
            .from(saleItems)
            .where(eq(saleItems.saleId, alreadyCommitted.id));
          return {
            sale: mapSaleRow(alreadyCommitted, committedItems),
            replayed: true,
          };
        }

        const seqResult = await tx.execute<{ nextval: string }>(
          sql`SELECT nextval('sales_number_seq') AS nextval`,
        );
        const seqRows = 'rows' in seqResult ? seqResult.rows : seqResult;
        const seqNum = Number(seqRows[0]?.nextval ?? 1);
        const saleNumber = `VTA-${String(seqNum).padStart(4, '0')}`;
        const saleId = generateUuidV7();

        const snapshots = await this.inventorySaleStock.reserveStockForSaleInTx(
          {
            txContext: tx,
            branchId: input.branchId,
            userId: input.sellerId,
            saleNumber,
            items: input.items,
          },
        );

        const saleEntity = input.buildSale({
          saleId,
          saleNumber,
          snapshots,
        });

        const [insertedSale] = await tx
          .insert(sales)
          .values({
            id: saleEntity.props.id,
            branchId: saleEntity.props.branchId,
            sellerId: saleEntity.props.sellerId,
            saleNumber: saleEntity.props.saleNumber,
            idempotencyKey: saleEntity.props.idempotencyKey,
            status: saleEntity.props.status,
            isCasualCustomer: saleEntity.props.isCasualCustomer,
            customerName: saleEntity.props.customerName,
            customerPhone: saleEntity.props.customerPhone,
            paymentMethod: saleEntity.props.paymentMethod,
            paymentCurrency: saleEntity.props.paymentCurrency,
            exchangeRate:
              saleEntity.props.exchangeRate !== null
                ? saleEntity.props.exchangeRate.toFixed(2)
                : null,
            subtotalAmount: saleEntity.props.subtotalAmount.toFixed(2),
            discountTotalAmount:
              saleEntity.props.discountTotalAmount.toFixed(2),
            totalAmount: saleEntity.props.totalAmount.toFixed(2),
            totalArrivalCost: saleEntity.props.totalArrivalCost.toFixed(2),
            totalProfit: saleEntity.props.totalProfit.toFixed(2),
            paidTotalAmount: saleEntity.props.paidTotalAmount.toFixed(2),
            amountTendered: saleEntity.props.amountTendered.toFixed(2),
            changeAmount: saleEntity.props.changeAmount.toFixed(2),
          })
          .returning();

        if (!insertedSale) {
          throw new Error('Failed to persist sale record');
        }

        const insertedItems = await tx
          .insert(saleItems)
          .values(
            saleEntity.props.items.map((item) => ({
              id: item.props.id,
              saleId: item.props.saleId,
              jewelId: item.props.jewelId,
              jewelSku: item.props.jewelSku,
              jewelName: item.props.jewelName,
              categoryName: item.props.categoryName,
              materialName: item.props.materialName,
              weightGrams: item.props.weightGrams.toFixed(3),
              quantity: item.props.quantity,
              officialUnitPrice: item.props.officialUnitPrice.toFixed(2),
              unitDiscount: item.props.unitDiscount.toFixed(2),
              unitPrice: item.props.unitPrice.toFixed(2),
              unitArrivalPrice: item.props.unitArrivalPrice.toFixed(2),
              lineTotal: item.props.lineTotal.toFixed(2),
              lineProfit: item.props.lineProfit.toFixed(2),
            })),
          )
          .returning();

        return {
          sale: mapSaleRow(insertedSale, insertedItems),
          replayed: false,
        };
      });
    } catch (error) {
      if (isUniqueConstraintError(error, 'sales_idempotency_key_unique')) {
        const existing = await this.findByIdempotencyKey(
          input.branchId,
          input.idempotencyKey,
        );
        if (existing) {
          if (existing.props.sellerId !== input.sellerId) {
            throw new ConflictDomainException(
              'La clave de idempotencia pertenece a otra operación',
              'IDEMPOTENCY_KEY_CONFLICT',
            );
          }
          return { sale: existing, replayed: true };
        }
      }
      throw error;
    }
  }

  async voidSaleTransactional(
    input: VoidSaleTransactionalInput,
  ): Promise<SaleEntity> {
    return this.drizzle.runInTransaction(async (tx) => {
      const [lockedSale] = await tx
        .select()
        .from(sales)
        .where(and(eq(sales.branchId, input.branchId), eq(sales.id, input.saleId)))
        .for('update')
        .limit(1);

      if (!lockedSale) {
        throw new NotFoundDomainException('Venta no encontrada');
      }

      if (lockedSale.status === 'VOIDED') {
        throw new ConflictDomainException(
          'Esta venta ya fue anulada previamente',
          'SALE_ALREADY_VOIDED',
        );
      }

      const items = await tx
        .select()
        .from(saleItems)
        .where(eq(saleItems.saleId, lockedSale.id));

      const [updatedSale] = await tx
        .update(sales)
        .set({
          status: 'VOIDED',
          voidedAt: new Date(),
          voidedById: input.voidedById,
          voidReason: input.reason,
        })
        .where(eq(sales.id, lockedSale.id))
        .returning();

      if (!updatedSale) {
        throw new Error('Failed to void sale');
      }

      await this.inventorySaleStock.restoreStockForVoidedSaleInTx({
        txContext: tx,
        branchId: input.branchId,
        userId: input.voidedById,
        saleNumber: lockedSale.saleNumber,
        reason: input.reason,
        items: items.map((item) => ({
          jewelId: item.jewelId,
          quantity: item.quantity,
        })),
      });

      return mapSaleRow(updatedSale, items);
    });
  }
}
