import { Injectable } from '@nestjs/common';
import { PublicShowcaseConfigDto } from '@alex-joyeria/shared-schemas';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import { GetOperationalSettingsUseCasePort } from '../../../settings/application/ports/in/settings.use-cases.port';
import { GetPublicShowcaseConfigUseCasePort } from '../ports/in/inventory.use-cases.port';

@Injectable()
export class GetPublicShowcaseConfigUseCase implements GetPublicShowcaseConfigUseCasePort {
  constructor(
    private readonly catalogLookup: CatalogLookupPort,
    private readonly operationalSettings: GetOperationalSettingsUseCasePort,
  ) {}

  async execute(): Promise<PublicShowcaseConfigDto> {
    const [settings, names] = await Promise.all([
      this.operationalSettings.execute(),
      this.catalogLookup.getActiveNamesMaps(),
    ]);

    return {
      storeName: settings.storeName,
      currencySymbol: settings.currencySymbol,
      currencyCode: settings.currencyCode,
      displayDecimals: settings.displayDecimals,
      categories: Array.from(names.categories.entries()).map(([id, name]) => ({
        id,
        name,
      })),
      materials: Array.from(names.materials.entries()).map(([id, name]) => ({
        id,
        name,
      })),
    };
  }
}
