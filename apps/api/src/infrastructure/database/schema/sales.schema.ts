import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { branches } from './branches.schema';
import { jewels } from './inventory.schema';
import { users } from './users.schema';

export const sales = pgTable(
  'sales',
  {
    id: uuid('id').primaryKey(),
    branchId: uuid('branch_id')
      .notNull()
      .references(() => branches.id, { onDelete: 'restrict' }),
    sellerId: uuid('seller_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    saleNumber: varchar('sale_number', { length: 32 }).notNull().unique(),
    idempotencyKey: uuid('idempotency_key').notNull().unique(),
    status: varchar('status', { length: 20 }).notNull().default('COMPLETED'),
    isCasualCustomer: boolean('is_casual_customer').notNull().default(false),
    customerName: varchar('customer_name', { length: 150 }).notNull(),
    customerPhone: varchar('customer_phone', { length: 40 }),
    paymentMethod: varchar('payment_method', { length: 20 }).notNull(),
    paymentCurrency: varchar('payment_currency', { length: 10 }).notNull(),
    exchangeRate: numeric('exchange_rate', { precision: 10, scale: 2 }),
    subtotalAmount: numeric('subtotal_amount', {
      precision: 12,
      scale: 2,
    }).notNull(),
    discountTotalAmount: numeric('discount_total_amount', {
      precision: 12,
      scale: 2,
    })
      .notNull()
      .default('0.00'),
    totalAmount: numeric('total_amount', {
      precision: 12,
      scale: 2,
    }).notNull(),
    totalArrivalCost: numeric('total_arrival_cost', {
      precision: 12,
      scale: 2,
    }).notNull(),
    totalProfit: numeric('total_profit', {
      precision: 12,
      scale: 2,
    }).notNull(),
    paidTotalAmount: numeric('paid_total_amount', {
      precision: 12,
      scale: 2,
    }).notNull(),
    amountTendered: numeric('amount_tendered', {
      precision: 12,
      scale: 2,
    }).notNull(),
    changeAmount: numeric('change_amount', {
      precision: 12,
      scale: 2,
    }).notNull(),
    voidedAt: timestamp('voided_at', { withTimezone: true }),
    voidedById: uuid('voided_by_id').references(() => users.id, {
      onDelete: 'restrict',
    }),
    voidReason: varchar('void_reason', { length: 240 }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_sales_branch_date').on(table.branchId, table.createdAt),
    index('idx_sales_seller_date').on(table.sellerId, table.createdAt),
    index('idx_sales_status').on(table.status),
    check('chk_sales_status', sql`${table.status} IN ('COMPLETED', 'VOIDED')`),
    check('chk_sales_payment_method', sql`${table.paymentMethod} IN ('CASH')`),
    check(
      'chk_sales_payment_currency',
      sql`${table.paymentCurrency} IN ('USD', 'BOB')`,
    ),
    check(
      'chk_sales_exchange_rate',
      sql`${table.exchangeRate} IS NULL OR ${table.exchangeRate} > 0`,
    ),
    check('chk_sales_subtotal_non_negative', sql`${table.subtotalAmount} >= 0`),
    check(
      'chk_sales_discount_non_negative',
      sql`${table.discountTotalAmount} >= 0`,
    ),
    check('chk_sales_total_non_negative', sql`${table.totalAmount} >= 0`),
    check(
      'chk_sales_arrival_cost_non_negative',
      sql`${table.totalArrivalCost} >= 0`,
    ),
    check(
      'chk_sales_paid_total_non_negative',
      sql`${table.paidTotalAmount} >= 0`,
    ),
    check('chk_sales_tendered_non_negative', sql`${table.amountTendered} >= 0`),
    check('chk_sales_change_non_negative', sql`${table.changeAmount} >= 0`),
  ],
);

export const saleItems = pgTable(
  'sale_items',
  {
    id: uuid('id').primaryKey(),
    saleId: uuid('sale_id')
      .notNull()
      .references(() => sales.id, { onDelete: 'cascade' }),
    jewelId: uuid('jewel_id')
      .notNull()
      .references(() => jewels.id, { onDelete: 'restrict' }),
    jewelSku: varchar('jewel_sku', { length: 40 }).notNull(),
    jewelName: varchar('jewel_name', { length: 160 }).notNull(),
    categoryName: varchar('category_name', { length: 80 }).notNull(),
    materialName: varchar('material_name', { length: 80 }).notNull(),
    weightGrams: numeric('weight_grams', { precision: 10, scale: 3 }).notNull(),
    quantity: integer('quantity').notNull(),
    officialUnitPrice: numeric('official_unit_price', {
      precision: 12,
      scale: 2,
    }).notNull(),
    unitDiscount: numeric('unit_discount', {
      precision: 12,
      scale: 2,
    })
      .notNull()
      .default('0.00'),
    unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
    unitArrivalPrice: numeric('unit_arrival_price', {
      precision: 12,
      scale: 2,
    }).notNull(),
    lineTotal: numeric('line_total', { precision: 12, scale: 2 }).notNull(),
    lineProfit: numeric('line_profit', { precision: 12, scale: 2 }).notNull(),
  },
  (table) => [
    index('idx_sale_items_sale').on(table.saleId),
    check('chk_sale_items_weight_positive', sql`${table.weightGrams} > 0`),
    check('chk_sale_items_qty_positive', sql`${table.quantity} >= 1`),
    check(
      'chk_sale_items_official_non_negative',
      sql`${table.officialUnitPrice} >= 0`,
    ),
    check(
      'chk_sale_items_discount_non_negative',
      sql`${table.unitDiscount} >= 0`,
    ),
    check('chk_sale_items_unit_non_negative', sql`${table.unitPrice} >= 0`),
    check(
      'chk_sale_items_arrival_non_negative',
      sql`${table.unitArrivalPrice} >= 0`,
    ),
    check(
      'chk_sale_items_line_total_non_negative',
      sql`${table.lineTotal} >= 0`,
    ),
    check(
      'chk_sale_items_not_below_arrival',
      sql`${table.unitPrice} >= ${table.unitArrivalPrice}`,
    ),
  ],
);

export type SaleRow = typeof sales.$inferSelect;
export type NewSaleRow = typeof sales.$inferInsert;
export type SaleItemRow = typeof saleItems.$inferSelect;
export type NewSaleItemRow = typeof saleItems.$inferInsert;
