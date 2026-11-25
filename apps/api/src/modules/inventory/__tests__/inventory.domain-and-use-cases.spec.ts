import { MAX_JEWEL_IMAGE_BYTES } from '@alex-joyeria/shared-schemas';
import {
  CatalogLookupPort,
  CatalogNamesMaps,
  CatalogSelectionResult,
} from '../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import { GetOperationalSettingsUseCasePort } from '../../settings/application/ports/in/settings.use-cases.port';
import { BranchContext, BranchContextPort } from '../../../common/application/ports/branch-context.port';
import {
  MediaFolder,
  MediaStoragePort,
  SaveImageInput,
} from '../../../common/application/ports/media-storage.port';
import {
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../../common/domain/domain.exception';
import {
  AdjustStockPersistenceInput,
  CreateJewelPersistenceInput,
  InventoryRepositoryPort,
  JewelPersistenceRecord,
  PaginatedJewelRecords,
  UpdateJewelPersistenceInput,
} from '../application/ports/out/inventory-repository.port';
import { CreateJewelUseCase } from '../application/use-cases/create-jewel.use-case';
import { ListJewelsUseCase } from '../application/use-cases/query-jewels.use-case';
import { UpdateJewelUseCase } from '../application/use-cases/update-jewel.use-case';
import { UploadJewelImageUseCase } from '../application/use-cases/upload-and-delete-jewel.use-case';
import { InventoryMovementEntity } from '../domain/entities/inventory-movement.entity';
import { JewelEntity } from '../domain/entities/jewel.entity';

class InMemoryInventoryRepository extends InventoryRepositoryPort {
  public items = new Map<string, JewelPersistenceRecord>();
  public lastQuerySortBy: string | undefined;
  private seq = 0;

  async findPaginated(
    _branchId: string,
    query: { sortBy?: string },
  ): Promise<PaginatedJewelRecords> {
    this.lastQuerySortBy = query.sortBy;
    return { items: Array.from(this.items.values()), total: this.items.size };
  }

  async findById(
    _branchId: string,
    jewelId: string,
  ): Promise<JewelPersistenceRecord | null> {
    return this.items.get(jewelId) ?? null;
  }

  async existsActiveSku(sku: string, excludeJewelId?: string): Promise<boolean> {
    return Array.from(this.items.values()).some(
      (item) =>
        item.sku.toUpperCase() === sku.toUpperCase() &&
        item.id !== excludeJewelId &&
        item.deletedAt === null,
    );
  }

  async generateNextSku(): Promise<string> {
    this.seq += 1;
    return `JOY-${String(this.seq).padStart(4, '0')}`;
  }

  async createWithInitialStock(
    input: CreateJewelPersistenceInput,
  ): Promise<JewelPersistenceRecord> {
    const record: JewelPersistenceRecord = {
      id: input.id,
      sku: input.sku,
      name: input.name,
      description: input.description,
      categoryId: input.categoryId,
      materialId: input.materialId,
      weightGrams: input.weightGrams,
      arrivalPrice: input.arrivalPrice,
      salePrice: input.salePrice,
      profit: input.profit,
      imagePath: null,
      stock: input.initialStock,
      minStockAlert: input.minStockAlert,
      createdById: input.createdById,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    };
    this.items.set(record.id, record);
    return record;
  }

  async updateJewel(
    input: UpdateJewelPersistenceInput,
  ): Promise<JewelPersistenceRecord> {
    const existing = this.items.get(input.jewelId);
    if (!existing) throw new Error('Missing jewel');
    const updated: JewelPersistenceRecord = {
      ...existing,
      sku: input.sku ?? existing.sku,
      name: input.name ?? existing.name,
      description:
        input.description !== undefined
          ? input.description
          : existing.description,
      categoryId: input.categoryId ?? existing.categoryId,
      materialId: input.materialId ?? existing.materialId,
      weightGrams: input.weightGrams ?? existing.weightGrams,
      arrivalPrice: input.arrivalPrice ?? existing.arrivalPrice,
      salePrice: input.salePrice ?? existing.salePrice,
      profit: input.profit ?? existing.profit,
      minStockAlert:
        input.minStockAlert !== undefined
          ? input.minStockAlert
          : existing.minStockAlert,
      updatedAt: new Date(),
    };
    this.items.set(updated.id, updated);
    return updated;
  }

  async updateImagePath(
    _branchId: string,
    jewelId: string,
    imagePath: string | null,
  ): Promise<JewelPersistenceRecord> {
    const existing = this.items.get(jewelId);
    if (!existing) throw new Error('Missing jewel');
    const updated: JewelPersistenceRecord = {
      ...existing,
      imagePath,
      updatedAt: new Date(),
    };
    this.items.set(updated.id, updated);
    return updated;
  }

  async adjustStockTransactional(
    _input: AdjustStockPersistenceInput,
  ): Promise<{
    jewel: JewelPersistenceRecord;
    movement: InventoryMovementEntity;
  }> {
    throw new Error('Not needed in unit test');
  }

  async listMovements(): Promise<InventoryMovementEntity[]> {
    return [];
  }

  async softDelete(): Promise<boolean> {
    return true;
  }
}

class FakeBranchContext extends BranchContextPort {
  async resolveDefaultBranch(): Promise<BranchContext> {
    return { branchId: 'branch-1', code: 'MAIN', name: 'Casa Matriz' };
  }
}

class FakeCatalogLookup extends CatalogLookupPort {
  async resolveActiveCategoryAndMaterial(
    categoryId: string,
    materialId: string,
  ): Promise<CatalogSelectionResult> {
    const now = new Date().toISOString();
    return {
      category: {
        id: categoryId,
        name: 'Anillos',
        slug: 'anillos',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      material: {
        id: materialId,
        name: 'Oro 18K',
        slug: 'oro-18k',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    };
  }

  async getNamesMaps(): Promise<CatalogNamesMaps> {
    return {
      categories: new Map([['cat-1', 'Anillos']]),
      materials: new Map([['mat-1', 'Oro 18K']]),
    };
  }
}

class FakeOperationalSettings extends GetOperationalSettingsUseCasePort {
  async execute() {
    return {
      storeName: 'ALEX JOYERÍA',
      currencyCode: 'USD',
      currencySymbol: '$',
      displayDecimals: 0,
      defaultProfitAmount: 150,
      lowStockThreshold: 3,
    };
  }
}

describe('Inventory Domain & Blind-Cost Use Cases', () => {
  it('enforces JewelEntity weight invariant and strict role projection', () => {
    expect(
      () =>
        new JewelEntity({
          id: 'j1',
          sku: 'JOY-0001',
          name: 'Anillo',
          description: null,
          categoryId: 'cat-1',
          categoryName: 'Anillos',
          materialId: 'mat-1',
          materialName: 'Oro 18K',
          weightGrams: 0,
          arrivalPrice: 100,
          salePrice: 250,
          profit: 150,
          imagePath: null,
          stock: 2,
          minStockAlert: null,
          createdById: 'u1',
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        }),
    ).toThrow(ValidationDomainException);

    const jewel = new JewelEntity({
      id: 'j1',
      sku: 'JOY-0001',
      name: 'Anillo Solitario',
      description: null,
      categoryId: 'cat-1',
      categoryName: 'Anillos',
      materialId: 'mat-1',
      materialName: 'Oro 18K',
      weightGrams: 4.5,
      arrivalPrice: 300,
      salePrice: 450,
      profit: 150,
      imagePath: null,
      stock: 2,
      minStockAlert: null,
      createdById: 'u1',
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    });

    const sellerView = jewel.toProjectionForRole('SELLER', 3);
    expect('arrivalPrice' in sellerView).toBe(false);
    expect('profit' in sellerView).toBe(false);
    expect('marginPercent' in sellerView).toBe(false);
    expect(sellerView.stockStatus).toBe('LOW_STOCK');

    const adminView = jewel.toProjectionForRole('ADMIN', 3);
    expect('arrivalPrice' in adminView).toBe(true);
    if ('arrivalPrice' in adminView) {
      expect(adminView.arrivalPrice).toBe(300);
      expect(adminView.profit).toBe(150);
      expect(adminView.marginPercent).toBe(33.33);
    }
  });

  it('forwards sortBy query and protects SELLER projection in ListJewelsUseCase', async () => {
    const repo = new InMemoryInventoryRepository();
    const createUseCase = new CreateJewelUseCase(
      repo,
      new FakeBranchContext(),
      new FakeCatalogLookup(),
      new FakeOperationalSettings(),
    );
    const listUseCase = new ListJewelsUseCase(
      repo,
      new FakeBranchContext(),
      new FakeCatalogLookup(),
      new FakeOperationalSettings(),
    );

    await createUseCase.execute('admin-1', 'ADMIN', {
      name: 'Collar Oro',
      categoryId: 'cat-1',
      materialId: 'mat-1',
      weightGrams: 10,
      arrivalPrice: 300,
      salePrice: 500,
      initialStock: 2,
    });

    const sellerList = await listUseCase.execute('SELLER', {
      page: 1,
      limit: 20,
      stockStatus: 'ALL',
      sortBy: 'sale_price_desc',
    });
    expect(repo.lastQuerySortBy).toBe('sale_price_desc');
    expect(sellerList.items).toHaveLength(1);
    expect('marginPercent' in sellerList.items[0]!).toBe(false);

    const adminList = await listUseCase.execute('ADMIN', {
      page: 1,
      limit: 20,
      stockStatus: 'ALL',
      sortBy: 'stock_asc',
    });
    expect(repo.lastQuerySortBy).toBe('stock_asc');
    if ('marginPercent' in adminList.items[0]!) {
      expect(adminList.items[0]!.marginPercent).toBe(40);
    }
  });

  it('creates jewel with blind-cost projection for SELLER and blocks price edits by SELLER', async () => {
    const repo = new InMemoryInventoryRepository();
    const createUseCase = new CreateJewelUseCase(
      repo,
      new FakeBranchContext(),
      new FakeCatalogLookup(),
      new FakeOperationalSettings(),
    );
    const updateUseCase = new UpdateJewelUseCase(
      repo,
      new FakeBranchContext(),
      new FakeCatalogLookup(),
      new FakeOperationalSettings(),
    );

    const createdBySeller = await createUseCase.execute('seller-1', 'SELLER', {
      name: 'Cadena Venezolana',
      categoryId: 'cat-1',
      materialId: 'mat-1',
      weightGrams: 5.2,
      arrivalPrice: 200,
      salePrice: 380,
      initialStock: 4,
    });

    expect(createdBySeller.sku).toBe('JOY-0001');
    expect('arrivalPrice' in createdBySeller).toBe(false);
    expect('profit' in createdBySeller).toBe(false);

    // Server persisted profit accurately as 380 - 200 = 180
    const stored = repo.items.get(createdBySeller.id);
    expect(stored?.profit).toBe(180);

    // SELLER cannot edit prices
    await expect(
      updateUseCase.execute('SELLER', createdBySeller.id, {
        salePrice: 500,
      }),
    ).rejects.toThrow(ForbiddenDomainException);

    // ADMIN updates arrivalPrice & salePrice and profit recalculates automatically
    const updatedByAdmin = await updateUseCase.execute(
      'ADMIN',
      createdBySeller.id,
      {
        arrivalPrice: 250,
        salePrice: 425,
      },
    );
    expect('profit' in updatedByAdmin).toBe(true);
    if ('profit' in updatedByAdmin) {
      expect(updatedByAdmin.profit).toBe(175);
    }
  });

  it('requests 15 MB upload limit when saving jewel images and preserves SELLER blind projection', async () => {
    const repo = new InMemoryInventoryRepository();
    const createUseCase = new CreateJewelUseCase(
      repo,
      new FakeBranchContext(),
      new FakeCatalogLookup(),
      new FakeOperationalSettings(),
    );

    let lastSaveInput: SaveImageInput | null = null;
    class FakeMediaStorage extends MediaStoragePort {
      async saveImage(input: SaveImageInput): Promise<string> {
        lastSaveInput = input;
        return 'jewels/uploaded-image.webp';
      }
      async deleteImage(): Promise<void> {}
      async getImageBuffer(
        _folder: MediaFolder,
        _filename: string,
      ): Promise<Buffer> {
        return Buffer.alloc(0);
      }
    }

    const uploadUseCase = new UploadJewelImageUseCase(
      repo,
      new FakeBranchContext(),
      new FakeMediaStorage(),
      new FakeCatalogLookup(),
      new FakeOperationalSettings(),
    );

    const created = await createUseCase.execute('seller-1', 'SELLER', {
      name: 'Pulsera Esmeralda',
      categoryId: 'cat-1',
      materialId: 'mat-1',
      weightGrams: 7.4,
      arrivalPrice: 300,
      salePrice: 450,
      initialStock: 2,
    });

    const uploaded = await uploadUseCase.execute(
      'SELLER',
      created.id,
      Buffer.from([0x89, 0x50, 0x4e, 0x47]),
    );

    expect(lastSaveInput).toMatchObject({
      folder: 'jewels',
      maxDimension: 1200,
      maxSizeBytes: MAX_JEWEL_IMAGE_BYTES,
    });
    expect(uploaded.imagePath).toBe('jewels/uploaded-image.webp');
    expect('arrivalPrice' in uploaded).toBe(false);
    expect('profit' in uploaded).toBe(false);
  });
});
