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

    const dto = existing.toDto();
    const [updated] = await this.drizzle.db
      .update(storeSettings)
      .set({
        storeName: input.storeName,
        currencyCode: input.currencyCode,
        currencySymbol: input.currencySymbol,
        displayDecimals: input.displayDecimals,
        defaultProfitAmount: input.defaultProfitAmount.toFixed(2),
        lowStockThreshold: input.lowStockThreshold,
        updatedAt: new Date(),
      })
      .where(eq(storeSettings.id, dto.id))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('No se pudo actualizar configuración');
    }

    return toDomain(updated);
  }
}
