CREATE TABLE "branches" (
	"id" uuid PRIMARY KEY NOT NULL,
	"code" varchar(32) NOT NULL,
	"name" varchar(120) NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "branches_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"full_name" varchar(150) NOT NULL,
	"phone" varchar(40),
	"avatar_path" varchar(255),
	"role" varchar(20) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"must_change_password" boolean DEFAULT true NOT NULL,
	"token_version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_users_role" CHECK ("users"."role" IN ('ADMIN', 'SELLER'))
);
--> statement-breakpoint
CREATE TABLE "refresh_tokens" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"token_hash" varchar(128) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refresh_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "store_settings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_name" varchar(120) DEFAULT 'ALEX JOYERÍA' NOT NULL,
	"currency_code" varchar(10) DEFAULT 'USD' NOT NULL,
	"currency_symbol" varchar(10) DEFAULT '$' NOT NULL,
	"display_decimals" smallint DEFAULT 0 NOT NULL,
	"default_profit_amount" numeric(12, 2) DEFAULT '150.00' NOT NULL,
	"low_stock_threshold" integer DEFAULT 3 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_store_settings_decimals" CHECK ("store_settings"."display_decimals" BETWEEN 0 AND 2),
	CONSTRAINT "chk_store_settings_profit" CHECK ("store_settings"."default_profit_amount" >= 0),
	CONSTRAINT "chk_store_settings_low_stock" CHECK ("store_settings"."low_stock_threshold" >= 0)
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(96) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "materials" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(96) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "materials_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "branch_inventory" (
	"id" uuid PRIMARY KEY NOT NULL,
	"branch_id" uuid NOT NULL,
	"jewel_id" uuid NOT NULL,
	"stock" integer DEFAULT 0 NOT NULL,
	"min_stock_alert" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_branch_inventory_branch_jewel" UNIQUE("branch_id","jewel_id"),
	CONSTRAINT "chk_branch_inventory_stock_non_negative" CHECK ("branch_inventory"."stock" >= 0),
	CONSTRAINT "chk_branch_inventory_min_alert" CHECK ("branch_inventory"."min_stock_alert" IS NULL OR "branch_inventory"."min_stock_alert" >= 0)
);
--> statement-breakpoint
CREATE TABLE "inventory_movements" (
	"id" uuid PRIMARY KEY NOT NULL,
	"branch_id" uuid NOT NULL,
	"jewel_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(24) NOT NULL,
	"quantity_delta" integer NOT NULL,
	"previous_stock" integer NOT NULL,
	"new_stock" integer NOT NULL,
	"reason" varchar(240),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_inv_movements_type" CHECK ("inventory_movements"."type" IN ('INITIAL_LOAD', 'RESTOCK', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'CORRECTION')),
	CONSTRAINT "chk_inv_movements_delta_nonzero" CHECK ("inventory_movements"."quantity_delta" <> 0),
	CONSTRAINT "chk_inv_movements_prev_non_negative" CHECK ("inventory_movements"."previous_stock" >= 0),
	CONSTRAINT "chk_inv_movements_new_non_negative" CHECK ("inventory_movements"."new_stock" >= 0)
);
--> statement-breakpoint
CREATE TABLE "jewels" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sku" varchar(40) NOT NULL,
	"name" varchar(160) NOT NULL,
	"description" text,
	"category_id" uuid NOT NULL,
	"material_id" uuid NOT NULL,
	"weight_grams" numeric(10, 3) NOT NULL,
	"arrival_price" numeric(12, 2) NOT NULL,
	"sale_price" numeric(12, 2) NOT NULL,
	"profit" numeric(12, 2) NOT NULL,
	"image_path" varchar(255),
	"created_by_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_jewels_weight_positive" CHECK ("jewels"."weight_grams" > 0),
	CONSTRAINT "chk_jewels_arrival_non_negative" CHECK ("jewels"."arrival_price" >= 0),
	CONSTRAINT "chk_jewels_sale_non_negative" CHECK ("jewels"."sale_price" >= 0)
);
--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_inventory" ADD CONSTRAINT "branch_inventory_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_inventory" ADD CONSTRAINT "branch_inventory_jewel_id_jewels_id_fk" FOREIGN KEY ("jewel_id") REFERENCES "public"."jewels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_jewel_id_jewels_id_fk" FOREIGN KEY ("jewel_id") REFERENCES "public"."jewels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jewels" ADD CONSTRAINT "jewels_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jewels" ADD CONSTRAINT "jewels_material_id_materials_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jewels" ADD CONSTRAINT "jewels_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_branches_single_default" ON "branches" USING btree ("is_default") WHERE "branches"."is_default" = true;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_users_email_lower" ON "users" USING btree (LOWER("email"));--> statement-breakpoint
CREATE INDEX "idx_users_role_active" ON "users" USING btree ("role","is_active");--> statement-breakpoint
CREATE INDEX "idx_refresh_tokens_user_active" ON "refresh_tokens" USING btree ("user_id") WHERE "refresh_tokens"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "idx_refresh_tokens_family" ON "refresh_tokens" USING btree ("family_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_categories_name_lower" ON "categories" USING btree (LOWER("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "uq_materials_name_lower" ON "materials" USING btree (LOWER("name"));--> statement-breakpoint
CREATE INDEX "idx_branch_inventory_stock" ON "branch_inventory" USING btree ("branch_id","stock");--> statement-breakpoint
CREATE INDEX "idx_inv_movements_jewel_date" ON "inventory_movements" USING btree ("jewel_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_inv_movements_branch_date" ON "inventory_movements" USING btree ("branch_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_jewels_sku_active" ON "jewels" USING btree (UPPER("sku")) WHERE "jewels"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_jewels_active_filters" ON "jewels" USING btree ("category_id","material_id","created_at") WHERE "jewels"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_jewels_name_active" ON "jewels" USING btree (LOWER("name")) WHERE "jewels"."deleted_at" is null;