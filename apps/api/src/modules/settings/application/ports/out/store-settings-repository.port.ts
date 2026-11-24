import { UpdateStoreSettingsInput } from '@alex-joyeria/shared-schemas';
import { StoreSettingsEntity } from '../../../domain/entities/store-settings.entity';

export abstract class StoreSettingsRepositoryPort {
  abstract getSingleton(): Promise<StoreSettingsEntity | null>;
  abstract updateSingleton(
    input: UpdateStoreSettingsInput,
  ): Promise<StoreSettingsEntity>;
}
