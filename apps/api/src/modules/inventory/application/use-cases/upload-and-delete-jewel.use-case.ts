import { Injectable } from '@nestjs/common';
import {
  JewelDto,
  MAX_JEWEL_IMAGE_BYTES,
  UserRole,
} from '@alex-joyeria/shared-schemas';
import { BranchContextPort } from '../../../../common/application/ports/branch-context.port';
import { MediaStoragePort } from '../../../../common/application/ports/media-storage.port';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { CatalogLookupPort } from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import { GetOperationalSettingsUseCasePort } from '../../../settings/application/ports/in/settings.use-cases.port';
import {
  SoftDeleteJewelUseCasePort,
  UploadJewelImageUseCasePort,
} from '../ports/in/inventory.use-cases.port';
import { InventoryRepositoryPort } from '../ports/out/inventory-repository.port';
import { buildJewelEntity } from './jewel-presenter.helper';

@Injectable()
export class UploadJewelImageUseCase extends UploadJewelImageUseCasePort {
  constructor(
    private readonly inventoryRepo: InventoryRepositoryPort,
    private readonly branchContext: BranchContextPort,
    private readonly mediaStorage: MediaStoragePort,
    private readonly catalogLookup: CatalogLookupPort,
    private readonly operationalSettings: GetOperationalSettingsUseCasePort,
  ) {
    super();
  }

  async execute(
    role: UserRole,
    jewelId: string,
    fileBuffer: Buffer,
  ): Promise<JewelDto> {
    const [branch, settings] = await Promise.all([
      this.branchContext.resolveDefaultBranch(),
      this.operationalSettings.execute(),
    ]);

    const existing = await this.inventoryRepo.findById(branch.branchId, jewelId);
    if (!existing) {
      throw new NotFoundDomainException('Joya no encontrada');
    }

    const newImagePath = await this.mediaStorage.saveImage({
      buffer: fileBuffer,
      folder: 'jewels',
      maxDimension: 1200,
      maxSizeBytes: MAX_JEWEL_IMAGE_BYTES,
    });

    const updated = await this.inventoryRepo.updateImagePath(
      branch.branchId,
      jewelId,
      newImagePath,
    );

    if (existing.imagePath) {
      await this.mediaStorage.deleteImage(existing.imagePath);
    }

    const names = await this.catalogLookup.getNamesMaps();
    return buildJewelEntity(updated, names).toProjectionForRole(
      role,
      settings.lowStockThreshold,
    );
  }
}

@Injectable()
export class SoftDeleteJewelUseCase extends SoftDeleteJewelUseCasePort {
  constructor(private readonly inventoryRepo: InventoryRepositoryPort) {
    super();
  }

  async execute(jewelId: string): Promise<{ deleted: true }> {
    const deleted = await this.inventoryRepo.softDelete(jewelId);
    if (!deleted) {
      throw new NotFoundDomainException('Joya no encontrada');
    }
    return { deleted: true };
  }
}
