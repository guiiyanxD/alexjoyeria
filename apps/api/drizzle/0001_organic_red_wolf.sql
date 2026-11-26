CREATE TABLE "sale_items" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sale_id" uuid NOT NULL,
	"jewel_id" uuid NOT NULL,
	"jewel_sku" varchar(40) NOT NULL,
	"jewel_name" varchar(160) NOT NULL,
	"category_name" varchar(80) NOT NULL,
	"material_name" varchar(80) NOT NULL,
	"weight_grams" numeric(10, 3) NOT NULL,
	"quantity" integer NOT NULL,
	"official_unit_price" numeric(12, 2) NOT NULL,
	"unit_discount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"unit_price" numeric(12, 2) NOT NULL,
	"unit_arrival_price" numeric(12, 2) NOT NULL,
	"line_total" numeric(12, 2) NOT NULL,
	"line_profit" numeric(12, 2) NOT NULL,
	CONSTRAINT "chk_sale_items_weight_positive" CHECK ("sale_items"."weight_grams" > 0),
	CONSTRAINT "chk_sale_items_qty_positive" CHECK ("sale_items"."quantity" >= 1),
	CONSTRAINT "chk_sale_items_official_non_negative" CHECK ("sale_items"."official_unit_price" >= 0),
	CONSTRAINT "chk_sale_items_discount_non_negative" CHECK ("sale_items"."unit_discount" >= 0),
	CONSTRAINT "chk_sale_items_unit_non_negative" CHECK ("sale_items"."unit_price" >= 0),
	CONSTRAINT "chk_sale_items_arrival_non_negative" CHECK ("sale_items"."unit_arrival_price" >= 0),
	CONSTRAINT "chk_sale_items_line_total_non_negative" CHECK ("sale_items"."line_total" >= 0),
	CONSTRAINT "chk_sale_items_not_below_arrival" CHECK ("sale_items"."unit_price" >= "sale_items"."unit_arrival_price")
);
--> statement-breakpoint
CREATE TABLE "sales" (
	"id" uuid PRIMARY KEY NOT NULL,
	"branch_id" uuid NOT NULL,
	"seller_id" uuid NOT NULL,
	"sale_number" varchar(32) NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"status" varchar(20) DEFAULT 'COMPLETED' NOT NULL,
	"is_casual_customer" boolean DEFAULT false NOT NULL,
	"customer_name" varchar(150) NOT NULL,
	"customer_phone" varchar(40),
	"payment_method" varchar(20) NOT NULL,
	"payment_currency" varchar(10) NOT NULL,
	"exchange_rate" numeric(10, 2),
	"subtotal_amount" numeric(12, 2) NOT NULL,
	"discount_total_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"total_amount" numeric(12, 2) NOT NULL,
	"total_arrival_cost" numeric(12, 2) NOT NULL,
	"total_profit" numeric(12, 2) NOT NULL,
	"paid_total_amount" numeric(12, 2) NOT NULL,
	"amount_tendered" numeric(12, 2) NOT NULL,
	"change_amount" numeric(12, 2) NOT NULL,
	"voided_at" timestamp with time zone,
	"voided_by_id" uuid,
	"void_reason" varchar(240),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sales_sale_number_unique" UNIQUE("sale_number"),
	CONSTRAINT "sales_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "chk_sales_status" CHECK ("sales"."status" IN ('COMPLETED', 'VOIDED')),
	CONSTRAINT "chk_sales_payment_method" CHECK ("sales"."payment_method" IN ('CASH')),
	CONSTRAINT "chk_sales_payment_currency" CHECK ("sales"."payment_currency" IN ('USD', 'BOB')),
	CONSTRAINT "chk_sales_exchange_rate" CHECK ("sales"."exchange_rate" IS NULL OR "sales"."exchange_rate" > 0),
	CONSTRAINT "chk_sales_subtotal_non_negative" CHECK ("sales"."subtotal_amount" >= 0),
	CONSTRAINT "chk_sales_discount_non_negative" CHECK ("sales"."discount_total_amount" >= 0),
	CONSTRAINT "chk_sales_total_non_negative" CHECK ("sales"."total_amount" >= 0),
	CONSTRAINT "chk_sales_arrival_cost_non_negative" CHECK ("sales"."total_arrival_cost" >= 0),
	CONSTRAINT "chk_sales_paid_total_non_negative" CHECK ("sales"."paid_total_amount" >= 0),
	CONSTRAINT "chk_sales_tendered_non_negative" CHECK ("sales"."amount_tendered" >= 0),
	CONSTRAINT "chk_sales_change_non_negative" CHECK ("sales"."change_amount" >= 0)
);
--> statement-breakpoint
ALTER TABLE "inventory_movements" DROP CONSTRAINT "chk_inv_movements_type";--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_jewel_id_jewels_id_fk" FOREIGN KEY ("jewel_id") REFERENCES "public"."jewels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_voided_by_id_users_id_fk" FOREIGN KEY ("voided_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_sale_items_sale" ON "sale_items" USING btree ("sale_id");--> statement-breakpoint
CREATE INDEX "idx_sales_branch_date" ON "sales" USING btree ("branch_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_sales_seller_date" ON "sales" USING btree ("seller_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_sales_status" ON "sales" USING btree ("status");--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD CONSTRAINT "chk_inv_movements_type" CHECK ("inventory_movements"."type" IN ('INITIAL_LOAD', 'RESTOCK', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'CORRECTION', 'SALE', 'SALE_VOID'));
--> statement-breakpoint
CREATE SEQUENCE IF NOT EXISTS "sales_number_seq" START WITH 1 INCREMENT BY 1;