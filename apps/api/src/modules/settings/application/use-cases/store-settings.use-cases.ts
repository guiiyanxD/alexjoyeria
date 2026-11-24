import { Injectable } from '@nestjs/common';
import {
  OperationalSettingsDto,
  StoreSettingsDto,
  UpdateStoreSettingsInput,
} from '@alex-joyeria/shared-schemas';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import {
  GetOperationalSettingsUseCasePort,
  GetStoreSettingsUseCasePort,
  UpdateStoreSettingsUseCasePort,
} from '../ports/in/settings.use-cases.port';
import { StoreSettingsRepositoryPort } from '../ports/out/store-settings-repository.port';

@Injectable()
export class GetStoreSettingsUseCase extends GetStoreSettingsUseCasePort {
  constructor(private readonly settingsRepo: StoreSettingsRepositoryPort) {
    super();
  }

  async execute(): Promise<StoreSettingsDto> {
    const settings = await this.settingsRepo.getSingleton();
    if (!settings) {
      throw new NotFoundDomainException(
        'Configuración de la tienda no inicializada',
        'STORE_SETTINGS_MISSING',
      );
    }
    return settings.toDto();
  }
}

@Injectable()
export class GetOperationalSettingsUseCase extends GetOperationalSettingsUseCasePort {
  constructor(private readonly settingsRepo: StoreSettingsRepositoryPort) {
    super();
  }

  async execute(): Promise<OperationalSettingsDto> {
    const settings = await this.settingsRepo.getSingleton();
    if (!settings) {
      throw new NotFoundDomainException(
        'Configuración de la tienda no inicializada',
        'STORE_SETTINGS_MISSING',
      );
    }
    return settings.toOperationalDto();
  }
}

@Injectable()
export class UpdateStoreSettingsUseCase extends UpdateStoreSettingsUseCasePort {
  constructor(private readonly settingsRepo: StoreSettingsRepositoryPort) {
    super();
  }

  async execute(input: UpdateStoreSettingsInput): Promise<StoreSettingsDto> {
    const updated = await this.settingsRepo.updateSingleton(input);
    return updated.toDto();
  }
}
