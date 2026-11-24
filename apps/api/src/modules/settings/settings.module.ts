import { Module } from '@nestjs/common';
import {
  GetOperationalSettingsUseCasePort,
  GetStoreSettingsUseCasePort,
  UpdateStoreSettingsUseCasePort,
} from './application/ports/in/settings.use-cases.port';
import { StoreSettingsRepositoryPort } from './application/ports/out/store-settings-repository.port';
import {
  GetOperationalSettingsUseCase,
  GetStoreSettingsUseCase,
  UpdateStoreSettingsUseCase,
} from './application/use-cases/store-settings.use-cases';
import { SettingsController } from './infrastructure/http/settings.controller';
import { DrizzleStoreSettingsRepository } from './infrastructure/persistence/drizzle-store-settings.repository';

@Module({
  controllers: [SettingsController],
  providers: [
    {
      provide: StoreSettingsRepositoryPort,
      useClass: DrizzleStoreSettingsRepository,
    },
    {
      provide: GetStoreSettingsUseCasePort,
      useClass: GetStoreSettingsUseCase,
    },
    {
      provide: GetOperationalSettingsUseCasePort,
      useClass: GetOperationalSettingsUseCase,
    },
    {
      provide: UpdateStoreSettingsUseCasePort,
      useClass: UpdateStoreSettingsUseCase,
    },
  ],
  exports: [GetOperationalSettingsUseCasePort],
})
export class SettingsModule {}
