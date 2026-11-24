import { Injectable } from '@nestjs/common';
import {
  JewelDto,
  JewelQueryInput,
  UserRole,
} from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import { GetOperationalSettingsUseCasePort } from '../../../settings/application/ports/in/settings.use-cases.port';
import {
  GetJewelByIdUseCasePort,
  JewelListResult,
  ListJewelsUseCasePort,
} from '../ports/in/inventory.use-cases.port';
import { InventoryRepositoryPort } from '../ports/out/inventory-repository.port';
import {
  buildJewelEntity,
  projectJewelsForRole,
} from './jewel-presenter.helper';

@Injectable()
export class ListJewelsUseCase extends ListJewelsUseCasePort {
  constructor(
    private readonly inventoryRepo: InventoryRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly catalogLookup: CatalogLookupPort,
    private readonly operationalSettings: GetOperationalSettingsUseCasePort,
  ) {
    super();
  }

  async execute(
    role: UserRole,
    query: JewelQueryInput,
  ): Promise<JewelListResult> {
    const [branch, settings] = await Promise.all([
      this.branchContext.resolveDefaultBranch(),
      this.operationalSettings.execute(),
    ]);

    const { items, total } = await this.inventoryRepo.findPaginated(
      branch.branchId,
      query,
      settings.lowStockThreshold,
    );

    const projected = await projectJewelsForRole(
      items,
      this.catalogLookup,
      role,
      settings.lowStockThreshold,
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

@Injectable()
export class GetJewelByIdUseCase extends GetJewelByIdUseCasePort {
  constructor(
    private readonly inventoryRepo: InventoryRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly catalogLookup: CatalogLookupPort,
    private readonly operationalSettings: GetOperationalSettingsUseCasePort,
  ) {
    super();
  }

  async execute(role: UserRole, jewelId: string): Promise<JewelDto> {
    const [branch, settings] = await Promise.all([
      this.branchContext.resolveDefaultBranch(),
      this.operationalSettings.execute(),
    ]);

    const record = await this.inventoryRepo.findById(branch.branchId, jewelId);
    if (!record) {
      throw new NotFoundDomainException('Joya no encontrada');
    }

    const names = await this.catalogLookup.getNamesMaps();
    return buildJewelEntity(record, names).toProjectionForRole(
      role,
      settings.lowStockThreshold,
    );
  }
}
