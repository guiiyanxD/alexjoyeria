import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  numeric,
  pgTable,
  smallint,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const storeSettings = pgTable(
  'store_settings',
  {
    id: uuid('id').primaryKey(),
    storeName: varchar('store_name', { length: 120 })
      .notNull()
      .default('ALEX JOYERÍA'),
    currencyCode: varchar('currency_code', { length: 10 })
      .notNull()
      .default('USD'),
    currencySymbol: varchar('currency_symbol', { length: 10 })
      .notNull()
      .default('$'),
    displayDecimals: smallint('display_decimals').notNull().default(0),
    defaultProfitAmount: numeric('default_profit_amount', {
      precision: 12,
      scale: 2,
    })
      .notNull()
      .default('150.00'),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(3),
    whatsappPhone: varchar('whatsapp_phone', { length: 20 }),
    whatsappMessageTemplate: varchar('whatsapp_message_template', {
      length: 500,
    }),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'chk_store_settings_decimals',
      sql`${table.displayDecimals} BETWEEN 0 AND 2`,
    ),
    check(
      'chk_store_settings_profit',
      sql`${table.defaultProfitAmount} >= 0`,
    ),
    check(
      'chk_store_settings_low_stock',
      sql`${table.lowStockThreshold} >= 0`,
    ),
    check(
      'chk_store_settings_whatsapp_phone',
      sql`${table.whatsappPhone} IS NULL OR ${table.whatsappPhone} ~ '^[1-9][0-9]{7,14}$'`,
    ),
  ],
);

export type StoreSettingsRow = typeof storeSettings.$inferSelect;
export type NewStoreSettingsRow = typeof storeSettings.$inferInsert;
