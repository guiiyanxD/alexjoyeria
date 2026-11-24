import { Injectable } from '@nestjs/common';
import {
  AdjustStockInput,
  InventoryMovementDto,
  UserRole,
} from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { generateUuidV7 } from '../../../../common/domain/uuid';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import { GetOperationalSettingsUseCasePort } from '../../../settings/application/ports/in/settings.use-cases.port';
import { StaffLookupPort } from '../../../staff/application/ports/in/staff-lookup.port';
import {
  AdjustStockResult,
  AdjustStockUseCasePort,
  ListJewelMovementsUseCasePort,
} from '../ports/in/inventory.use-cases.port';
import { InventoryRepositoryPort } from '../ports/out/inventory-repository.port';
import { buildJewelEntity } from './jewel-presenter.helper';

@Injectable()
export class AdjustStockUseCase extends AdjustStockUseCasePort {
  constructor(
    private readonly inventoryRepo: InventoryRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly catalogLookup: CatalogLookupPort,
    private readonly operationalSettings: GetOperationalSettingsUseCasePort,
    private readonly staffLookup: StaffLookupPort,
  ) {
    super();
  }

  async execute(
    actorId: string,
    role: UserRole,
    jewelId: string,
    input: AdjustStockInput,
  ): Promise<AdjustStockResult> {
    const [branch, settings] = await Promise.all([
      this.branchContext.resolveDefaultBranch(),
      this.operationalSettings.execute(),
    ]);

    const { jewel, movement } =
      await this.inventoryRepo.adjustStockTransactional({
        branchId: branch.branchId,
        jewelId,
        userId: actorId,
        movementId: generateUuidV7(),
        type: input.type,
        quantityDelta: input.quantityDelta,
        reason: input.reason,
      });

    const [catalogNames, staffNames] = await Promise.all([
      this.catalogLookup.getNamesMaps(),
      this.staffLookup.getNamesByIds([movement.userId]),
    ]);

    return {
      jewel: buildJewelEntity(jewel, catalogNames).toProjectionForRole(
        role,
        settings.lowStockThreshold,
      ),
      movement: movement.toDto(
        staffNames.get(movement.userId) ?? 'Personal de tienda',
      ),
    };
  }
}

@Injectable()
export class ListJewelMovementsUseCase extends ListJewelMovementsUseCasePort {
  constructor(
    private readonly inventoryRepo: InventoryRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly staffLookup: StaffLookupPort,
  ) {
    super();
  }

  async execute(jewelId: string): Promise<InventoryMovementDto[]> {
    const branch = await this.branchContext.resolveDefaultBranch();
    const existing = await this.inventoryRepo.findById(branch.branchId, jewelId);
    if (!existing) {
      throw new NotFoundDomainException('Joya no encontrada');
    }

    const movements = await this.inventoryRepo.listMovements(
      branch.branchId,
      jewelId,
    );
    const staffNames = await this.staffLookup.getNamesByIds(
      movements.map((m) => m.userId),
    );

    return movements.map((movement) =>
      movement.toDto(staffNames.get(movement.userId) ?? 'Personal de tienda'),
    );
  }
}
