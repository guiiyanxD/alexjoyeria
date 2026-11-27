import { isNull, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { branches } from './branches.schema';
import { categories, materials } from './catalog-config.schema';
import { users } from './users.schema';

export const jewels = pgTable(
  'jewels',
  {
    id: uuid('id').primaryKey(),
    sku: varchar('sku', { length: 40 }).notNull(),
    name: varchar('name', { length: 160 }).notNull(),
    description: text('description'),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    materialId: uuid('material_id')
      .notNull()
      .references(() => materials.id, { onDelete: 'restrict' }),
    weightGrams: numeric('weight_grams', { precision: 10, scale: 3 }).notNull(),
    arrivalPrice: numeric('arrival_price', {
      precision: 12,
      scale: 2,
    }).notNull(),
    salePrice: numeric('sale_price', { precision: 12, scale: 2 }).notNull(),
    profit: numeric('profit', { precision: 12, scale: 2 }).notNull(),
    imagePath: varchar('image_path', { length: 255 }),
    isPublished: boolean('is_published').notNull().default(true),
    createdById: uuid('created_by_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('uq_jewels_sku_active')
      .on(sql`UPPER(${table.sku})`)
      .where(isNull(table.deletedAt)),
    index('idx_jewels_active_filters')
      .on(table.categoryId, table.materialId, table.createdAt)
      .where(isNull(table.deletedAt)),
    index('idx_jewels_name_active')
      .on(sql`LOWER(${table.name})`)
      .where(isNull(table.deletedAt)),
    index('idx_jewels_public_showcase')
      .on(table.isPublished, table.categoryId, table.materialId)
      .where(sql`${table.deletedAt} IS NULL AND ${table.isPublished} = TRUE`),
    check('chk_jewels_weight_positive', sql`${table.weightGrams} > 0`),
    check('chk_jewels_arrival_non_negative', sql`${table.arrivalPrice} >= 0`),
    check('chk_jewels_sale_non_negative', sql`${table.salePrice} >= 0`),
  ],
);

export const branchInventory = pgTable(
  'branch_inventory',
  {
    id: uuid('id').primaryKey(),
    branchId: uuid('branch_id')
      .notNull()
      .references(() => branches.id, { onDelete: 'restrict' }),
    jewelId: uuid('jewel_id')
      .notNull()
      .references(() => jewels.id, { onDelete: 'restrict' }),
    stock: integer('stock').notNull().default(0),
    minStockAlert: integer('min_stock_alert'),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique('uq_branch_inventory_branch_jewel').on(
      table.branchId,
      table.jewelId,
    ),
    index('idx_branch_inventory_stock').on(table.branchId, table.stock),
    check('chk_branch_inventory_stock_non_negative', sql`${table.stock} >= 0`),
    check(
      'chk_branch_inventory_min_alert',
      sql`${table.minStockAlert} IS NULL OR ${table.minStockAlert} >= 0`,
    ),
  ],
);

export const inventoryMovements = pgTable(
  'inventory_movements',
  {
    id: uuid('id').primaryKey(),
    branchId: uuid('branch_id')
      .notNull()
      .references(() => branches.id, { onDelete: 'restrict' }),
    jewelId: uuid('jewel_id')
      .notNull()
      .references(() => jewels.id, { onDelete: 'restrict' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    type: varchar('type', { length: 24 }).notNull(),
    quantityDelta: integer('quantity_delta').notNull(),
    previousStock: integer('previous_stock').notNull(),
    newStock: integer('new_stock').notNull(),
    reason: varchar('reason', { length: 240 }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_inv_movements_jewel_date').on(table.jewelId, table.createdAt),
    index('idx_inv_movements_branch_date').on(table.branchId, table.createdAt),
    check(
      'chk_inv_movements_type',
      sql`${table.type} IN ('INITIAL_LOAD', 'RESTOCK', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'CORRECTION', 'SALE', 'SALE_VOID')`,
    ),
    check('chk_inv_movements_delta_nonzero', sql`${table.quantityDelta} <> 0`),
    check(
      'chk_inv_movements_prev_non_negative',
      sql`${table.previousStock} >= 0`,
    ),
    check('chk_inv_movements_new_non_negative', sql`${table.newStock} >= 0`),
  ],
);

export type JewelRow = typeof jewels.$inferSelect;
export type NewJewelRow = typeof jewels.$inferInsert;
export type BranchInventoryRow = typeof branchInventory.$inferSelect;
export type NewBranchInventoryRow = typeof branchInventory.$inferInsert;
export type InventoryMovementRow = typeof inventoryMovements.$inferSelect;
export type NewInventoryMovementRow = typeof inventoryMovements.$inferInsert;
