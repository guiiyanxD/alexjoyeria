import { Injectable } from '@nestjs/common';
import {
  CreateJewelInput,
  JewelDto,
  UserRole,
} from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import { ConflictDomainException } from '../../../../common/domain/domain.exception';
import { generateUuidV7 } from '../../../../common/domain/uuid';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import { GetOperationalSettingsUseCasePort } from '../../../settings/application/ports/in/settings.use-cases.port';
import {
  computeJewelProfit,
  JewelEntity,
  roundMoneyAmount,
  roundWeightGrams,
} from '../../domain/entities/jewel.entity';
import { CreateJewelUseCasePort } from '../ports/in/inventory.use-cases.port';
import { InventoryRepositoryPort } from '../ports/out/inventory-repository.port';

@Injectable()
export class CreateJewelUseCase extends CreateJewelUseCasePort {
  constructor(
    private readonly inventoryRepo: InventoryRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly catalogLookup: CatalogLookupPort,
    private readonly operationalSettings: GetOperationalSettingsUseCasePort,
  ) {
    super();
  }

  async execute(
    actorId: string,
    role: UserRole,
    input: CreateJewelInput,
  ): Promise<JewelDto> {
    const [branch, settings, taxonomy] = await Promise.all([
      this.branchContext.resolveDefaultBranch(),
      this.operationalSettings.execute(),
      this.catalogLookup.resolveActiveCategoryAndMaterial(
        input.categoryId,
        input.materialId,
      ),
    ]);

    const sku = input.sku
      ? input.sku.trim().toUpperCase()
      : await this.inventoryRepo.generateNextSku();

    const skuExists = await this.inventoryRepo.existsActiveSku(sku);
    if (skuExists) {
      throw new ConflictDomainException(
        `Ya existe una joya activa con el SKU ${sku}`,
        'SKU_ALREADY_EXISTS',
      );
    }

    const jewelId = generateUuidV7();
    const arrivalPrice = roundMoneyAmount(input.arrivalPrice);
    const salePrice = roundMoneyAmount(input.salePrice);
    const profit = computeJewelProfit(salePrice, arrivalPrice);
    const weightGrams = roundWeightGrams(input.weightGrams);

    // Validate domain invariants before persisting
    new JewelEntity({
      id: jewelId,
      sku,
      name: input.name,
      description: input.description ?? null,
      categoryId: taxonomy.category.id,
      categoryName: taxonomy.category.name,
      materialId: taxonomy.material.id,
      materialName: taxonomy.material.name,
      weightGrams,
      arrivalPrice,
      salePrice,
      profit,
      imagePath: null,
      isPublished: input.isPublished ?? true,
      stock: input.initialStock,
      minStockAlert: input.minStockAlert ?? null,
      createdById: actorId,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    });

    const created = await this.inventoryRepo.createWithInitialStock({
      id: jewelId,
      branchId: branch.branchId,
      inventoryId: generateUuidV7(),
      movementId: generateUuidV7(),
      sku,
      name: input.name,
      description: input.description ?? null,
      categoryId: taxonomy.category.id,
      materialId: taxonomy.material.id,
      weightGrams,
      arrivalPrice,
      salePrice,
      profit,
      isPublished: input.isPublished ?? true,
      initialStock: input.initialStock,
      minStockAlert: input.minStockAlert ?? null,
      createdById: actorId,
    });

    return new JewelEntity({
      ...created,
      categoryName: taxonomy.category.name,
      materialName: taxonomy.material.name,
    }).toProjectionForRole(role, settings.lowStockThreshold);
  }
}
