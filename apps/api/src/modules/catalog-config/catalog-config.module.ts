import { Module } from '@nestjs/common';
import {
  CatalogLookupPort,
  ManageCatalogUseCasePort,
} from './application/ports/in/catalog-config.use-cases.port';
import { CatalogTaxonomyRepositoryPort } from './application/ports/out/catalog-taxonomy-repository.port';
import { ManageCatalogUseCase } from './application/use-cases/manage-catalog.use-case';
import { CatalogConfigController } from './infrastructure/http/catalog-config.controller';
import { DrizzleCatalogTaxonomyRepository } from './infrastructure/persistence/drizzle-catalog-taxonomy.repository';

@Module({
  controllers: [CatalogConfigController],
  providers: [
    ManageCatalogUseCase,
    {
      provide: CatalogTaxonomyRepositoryPort,
      useClass: DrizzleCatalogTaxonomyRepository,
    },
    {
      provide: ManageCatalogUseCasePort,
      useExisting: ManageCatalogUseCase,
    },
    {
      provide: CatalogLookupPort,
      useExisting: ManageCatalogUseCase,
    },
  ],
  exports: [CatalogLookupPort],
})
export class CatalogConfigModule {}
