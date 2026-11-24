import {
  OperationalSettingsDto,
  StoreSettingsDto,
  UpdateStoreSettingsInput,
} from '@alex-joyeria/shared-schemas';

export abstract class GetStoreSettingsUseCasePort {
  abstract execute(): Promise<StoreSettingsDto>;
}

export abstract class GetOperationalSettingsUseCasePort {
  abstract execute(): Promise<OperationalSettingsDto>;
}

export abstract class UpdateStoreSettingsUseCasePort {
  abstract execute(input: UpdateStoreSettingsInput): Promise<StoreSettingsDto>;
}
