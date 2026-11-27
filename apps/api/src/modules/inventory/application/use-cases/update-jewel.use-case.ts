import { Injectable } from '@nestjs/common';
import {
  AdminUpdateJewelInput,
  JewelDto,
  SellerUpdateJewelInput,
  UserRole,
} from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  NotFoundDomainException,
} from '../../../../common/domain/domain.exception';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import { GetOperationalSettingsUseCasePort } from '../../../settings/application/ports/in/settings.use-cases.port';
import {
  computeJewelProfit,
  roundMoneyAmount,
  roundWeightGrams,
} from '../../domain/entities/jewel.entity';
import { UpdateJewelUseCasePort } from '../ports/in/inventory.use-cases.port';
import { InventoryRepositoryPort } from '../ports/out/inventory-repository.port';
import { buildJewelEntity } from './jewel-presenter.helper';

@Injectable()
export class UpdateJewelUseCase extends UpdateJewelUseCasePort {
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
    jewelId: string,
    input: AdminUpdateJewelInput | SellerUpdateJewelInput,
  ): Promise<JewelDto> {
    const [branch, settings] = await Promise.all([
      this.branchContext.resolveDefaultBranch(),
      this.operationalSettings.execute(),
    ]);

    const existing = await this.inventoryRepo.findById(branch.branchId, jewelId);
    if (!existing) {
      throw new NotFoundDomainException('Joya no encontrada');
    }

    const adminInput = input as AdminUpdateJewelInput;
    if (
      role === 'SELLER' &&
      (adminInput.arrivalPrice !== undefined ||
        adminInput.salePrice !== undefined ||
        adminInput.sku !== undefined ||
        adminInput.minStockAlert !== undefined)
    ) {
      throw new ForbiddenDomainException(
        'No tienes permisos para modificar precios, SKU ni alertas',
      );
    }

    const nextCategoryId = input.categoryId ?? existing.categoryId;
    const nextMaterialId = input.materialId ?? existing.materialId;
    if (input.categoryId !== undefined || input.materialId !== undefined) {
      await this.catalogLookup.resolveActiveCategoryAndMaterial(
        nextCategoryId,
        nextMaterialId,
      );
    }

    let nextSku: string | undefined;
    if (role === 'ADMIN' && adminInput.sku !== undefined) {
      nextSku = adminInput.sku.trim().toUpperCase();
      const duplicate = await this.inventoryRepo.existsActiveSku(
        nextSku,
        jewelId,
      );
      if (duplicate) {
        throw new ConflictDomainException(
          `Ya existe otra joya activa con el SKU ${nextSku}`,
          'SKU_ALREADY_EXISTS',
        );
      }
    }

    const nextArrival =
      role === 'ADMIN' && adminInput.arrivalPrice !== undefined
        ? roundMoneyAmount(adminInput.arrivalPrice)
        : existing.arrivalPrice;
    const nextSale =
      role === 'ADMIN' && adminInput.salePrice !== undefined
        ? roundMoneyAmount(adminInput.salePrice)
        : existing.salePrice;
    const nextProfit = computeJewelProfit(nextSale, nextArrival);

    const updated = await this.inventoryRepo.updateJewel({
      jewelId,
      branchId: branch.branchId,
      sku: nextSku,
      name: input.name,
      description: input.description,
      categoryId: input.categoryId,
      materialId: input.materialId,
      weightGrams:
        input.weightGrams !== undefined
          ? roundWeightGrams(input.weightGrams)
          : undefined,
      arrivalPrice: role === 'ADMIN' ? nextArrival : undefined,
      salePrice: role === 'ADMIN' ? nextSale : undefined,
      profit: role === 'ADMIN' ? nextProfit : undefined,
      isPublished: input.isPublished,
      minStockAlert:
        role === 'ADMIN' ? adminInput.minStockAlert : undefined,
    });

    const names = await this.catalogLookup.getNamesMaps();
    return buildJewelEntity(updated, names).toProjectionForRole(
      role,
      settings.lowStockThreshold,
    );
  }
}
