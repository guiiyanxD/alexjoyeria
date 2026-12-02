ALTER TABLE "store_settings" ADD COLUMN "whatsapp_phone" varchar(20);--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "whatsapp_message_template" varchar(500);--> statement-breakpoint
ALTER TABLE "store_settings" ADD CONSTRAINT "chk_store_settings_whatsapp_phone" CHECK ("store_settings"."whatsapp_phone" IS NULL OR "store_settings"."whatsapp_phone" ~ '^[1-9][0-9]{7,14}$');