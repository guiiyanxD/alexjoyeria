import { Injectable } from '@nestjs/common';
import { UpdateStoreSettingsInput } from '@alex-joyeria/shared-schemas';
import { eq } from 'drizzle-orm';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { DrizzleService } from '../../../../infrastructure/database/drizzle.service';
import {
  storeSettings,
  StoreSettingsRow,
} from '../../../../infrastructure/database/schema';
import { StoreSettingsRepositoryPort } from '../../application/ports/out/store-settings-repository.port';
import { StoreSettingsEntity } from '../../domain/entities/store-settings.entity';

function toDomain(row: StoreSettingsRow): StoreSettingsEntity {
  return new StoreSettingsEntity({
    id: row.id,
    storeName: row.storeName,
    currencyCode: row.currencyCode,
    currencySymbol: row.currencySymbol,
    displayDecimals: row.displayDecimals,
    defaultProfitAmount: Number(row.defaultProfitAmount),
    lowStockThreshold: row.lowStockThreshold,
    whatsappPhone: row.whatsappPhone ?? null,
    whatsappMessageTemplate: row.whatsappMessageTemplate ?? null,
    updatedAt: row.updatedAt,
  });
}

@Injectable()
export class DrizzleStoreSettingsRepository extends StoreSettingsRepositoryPort {
  constructor(private readonly drizzle: DrizzleService) {
    super();
  }

  async getSingleton(): Promise<StoreSettingsEntity | null> {
    const [row] = await this.drizzle.db.select().from(storeSettings).limit(1);
    return row ? toDomain(row) : null;
  }

  async updateSingleton(
    input: UpdateStoreSettingsInput,
  ): Promise<StoreSettingsEntity> {
    const existing = await this.getSingleton();
    if (!existing) {
      throw new NotFoundDomainException(
        'Configuración de la tienda no inicializada',
        'STORE_SETTINGS_MISSING',
      );
    }

    const patchSet: Partial<typeof storeSettings.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.storeName !== undefined) patchSet.storeName = input.storeName;
    if (input.currencyCode !== undefined) {
      patchSet.currencyCode = input.currencyCode;
    }
    if (input.currencySymbol !== undefined) {
      patchSet.currencySymbol = input.currencySymbol;
    }
    if (input.displayDecimals !== undefined) {
      patchSet.displayDecimals = input.displayDecimals;
    }
    if (input.defaultProfitAmount !== undefined) {
      patchSet.defaultProfitAmount = input.defaultProfitAmount.toFixed(2);
    }
    if (input.lowStockThreshold !== undefined) {
      patchSet.lowStockThreshold = input.lowStockThreshold;
    }
    if (input.whatsappPhone !== undefined) {
      patchSet.whatsappPhone = input.whatsappPhone;
    }
    if (input.whatsappMessageTemplate !== undefined) {
      patchSet.whatsappMessageTemplate = input.whatsappMessageTemplate;
    }

    const [updated] = await this.drizzle.db
      .update(storeSettings)
      .set(patchSet)
      .where(eq(storeSettings.id, existing.id))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('No se pudo actualizar configuración');
    }

    return toDomain(updated);
  }
}
