import { Controller, Get, Query } from '@nestjs/common';
import {
  PublicJewelShowcaseDto,
  PublicShowcaseConfigDto,
  PublicShowcaseQueryInput,
  publicShowcaseQuerySchema,
} from '@alex-joyeria/shared-schemas';
import { Public } from '../../../../common/infrastructure/http/auth-decorators';
import { PaginatedResult } from '../../../../common/infrastructure/http/response.interceptor';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import { GetOperationalSettingsUseCasePort } from '../../../settings/application/ports/in/settings.use-cases.port';
import { QueryPublicShowcaseUseCasePort } from '../../application/ports/in/inventory.use-cases.port';

@Public()
@Controller('public/showcase')
export class PublicShowcaseController {
  constructor(
    private readonly queryPublicShowcaseUseCase: QueryPublicShowcaseUseCasePort,
    private readonly catalogLookup: CatalogLookupPort,
    private readonly operationalSettings: GetOperationalSettingsUseCasePort,
  ) {}

  @Get('config')
  async getConfig(): Promise<PublicShowcaseConfigDto> {
    const [settings, names] = await Promise.all([
      this.operationalSettings.execute(),
      this.catalogLookup.getNamesMaps(),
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

  @Get()
  async list(
    @Query(new ZodValidationPipe(publicShowcaseQuerySchema))
    query: PublicShowcaseQueryInput,
  ): Promise<PaginatedResult<PublicJewelShowcaseDto>> {
    const result = await this.queryPublicShowcaseUseCase.execute(query);
    return new PaginatedResult(result.items, result.meta);
  }
}
