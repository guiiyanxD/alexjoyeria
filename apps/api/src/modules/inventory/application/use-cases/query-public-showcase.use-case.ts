import { Injectable } from '@nestjs/common';
import { PublicShowcaseQueryInput } from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import {
  PublicShowcaseResult,
  QueryPublicShowcaseUseCasePort,
} from '../ports/in/inventory.use-cases.port';
import { InventoryRepositoryPort } from '../ports/out/inventory-repository.port';
import { projectJewelsForPublicShowcase } from './jewel-presenter.helper';

@Injectable()
export class QueryPublicShowcaseUseCase extends QueryPublicShowcaseUseCasePort {
  constructor(
    private readonly inventoryRepo: InventoryRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly catalogLookup: CatalogLookupPort,
  ) {
    super();
  }

  async execute(
    query: PublicShowcaseQueryInput,
  ): Promise<PublicShowcaseResult> {
    const branch = await this.branchContext.resolveDefaultBranch();
    const { items, total } = await this.inventoryRepo.findPublicShowcase(
      branch.branchId,
      query,
    );

    const projected = await projectJewelsForPublicShowcase(
      items,
      this.catalogLookup,
    );

    return {
      items: projected,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }
}
