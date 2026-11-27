import { Module } from '@nestjs/common';
import { CatalogConfigModule } from '../catalog-config/catalog-config.module';
import { SettingsModule } from '../settings/settings.module';
import { StaffModule } from '../staff/staff.module';
import {
  AdjustStockUseCasePort,
  BulkPublishJewelsUseCasePort,
  CreateJewelUseCasePort,
  GetJewelByIdUseCasePort,
  GetPublicShowcaseConfigUseCasePort,
  ListJewelMovementsUseCasePort,
  ListJewelsUseCasePort,
  QueryPublicShowcaseUseCasePort,
  SoftDeleteJewelUseCasePort,
  UpdateJewelUseCasePort,
  UploadJewelImageUseCasePort,
} from './application/ports/in/inventory.use-cases.port';
import { InventorySaleStockPort } from './application/ports/in/inventory-sale-stock.port';
import { InventoryRepositoryPort } from './application/ports/out/inventory-repository.port';
import { CreateJewelUseCase } from './application/use-cases/create-jewel.use-case';
import { BulkPublishJewelsUseCase } from './application/use-cases/bulk-publish-jewels.use-case';
import { GetPublicShowcaseConfigUseCase } from './application/use-cases/get-public-showcase-config.use-case';
import { QueryPublicShowcaseUseCase } from './application/use-cases/query-public-showcase.use-case';
import {
  GetJewelByIdUseCase,
  ListJewelsUseCase,
} from './application/use-cases/query-jewels.use-case';
import {
  AdjustStockUseCase,
  ListJewelMovementsUseCase,
} from './application/use-cases/stock-movements.use-case';
import { UpdateJewelUseCase } from './application/use-cases/update-jewel.use-case';
import {
  SoftDeleteJewelUseCase,
  UploadJewelImageUseCase,
} from './application/use-cases/upload-and-delete-jewel.use-case';
import { InventoryController } from './infrastructure/http/inventory.controller';
import { PublicShowcaseController } from './infrastructure/http/public-showcase.controller';
import { DrizzleInventoryRepository } from './infrastructure/persistence/drizzle-inventory.repository';
import { DrizzleInventorySaleStockAdapter } from './infrastructure/persistence/drizzle-inventory-sale-stock.adapter';

@Module({
  imports: [CatalogConfigModule, SettingsModule, StaffModule],
  controllers: [InventoryController, PublicShowcaseController],
  providers: [
    {
      provide: InventoryRepositoryPort,
      useClass: DrizzleInventoryRepository,
    },
    {
      provide: InventorySaleStockPort,
      useClass: DrizzleInventorySaleStockAdapter,
    },
    {
      provide: ListJewelsUseCasePort,
      useClass: ListJewelsUseCase,
    },
    {
      provide: GetJewelByIdUseCasePort,
      useClass: GetJewelByIdUseCase,
    },
    {
      provide: CreateJewelUseCasePort,
      useClass: CreateJewelUseCase,
    },
    {
      provide: UpdateJewelUseCasePort,
      useClass: UpdateJewelUseCase,
    },
    {
      provide: UploadJewelImageUseCasePort,
      useClass: UploadJewelImageUseCase,
    },
    {
      provide: AdjustStockUseCasePort,
      useClass: AdjustStockUseCase,
    },
    {
      provide: ListJewelMovementsUseCasePort,
      useClass: ListJewelMovementsUseCase,
    },
    {
      provide: SoftDeleteJewelUseCasePort,
      useClass: SoftDeleteJewelUseCase,
    },
    {
      provide: BulkPublishJewelsUseCasePort,
      useClass: BulkPublishJewelsUseCase,
    },
    {
      provide: QueryPublicShowcaseUseCasePort,
      useClass: QueryPublicShowcaseUseCase,
    },
    {
      provide: GetPublicShowcaseConfigUseCasePort,
      useClass: GetPublicShowcaseConfigUseCase,
    },
  ],
  exports: [InventorySaleStockPort],
})
export class InventoryModule {}
