import {
  JewelDto,
  PublicJewelShowcaseDto,
  UserRole,
} from '@alex-joyeria/shared-schemas';
import {
  CatalogLookupPort,
  CatalogNamesMaps,
} from '../../../catalog-config/application/ports/in/catalog-config.use-cases.port';
import {
  JewelEntity,
  JewelProps,
} from '../../domain/entities/jewel.entity';
import { JewelPersistenceRecord } from '../ports/out/inventory-repository.port';

export function buildJewelEntity(
  record: JewelPersistenceRecord,
  names: CatalogNamesMaps,
): JewelEntity {
  const props: JewelProps = {
    id: record.id,
    sku: record.sku,
    name: record.name,
    description: record.description,
    categoryId: record.categoryId,
    categoryName: names.categories.get(record.categoryId) ?? 'Sin categoría',
    materialId: record.materialId,
    materialName: names.materials.get(record.materialId) ?? 'Sin material',
    weightGrams: record.weightGrams,
    arrivalPrice: record.arrivalPrice,
    salePrice: record.salePrice,
    profit: record.profit,
    imagePath: record.imagePath,
    isPublished: record.isPublished,
    stock: record.stock,
    minStockAlert: record.minStockAlert,
    createdById: record.createdById,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    deletedAt: record.deletedAt,
  };
  return new JewelEntity(props);
}

export async function projectJewelsForRole(
  records: JewelPersistenceRecord[],
  catalogLookup: CatalogLookupPort,
  role: UserRole,
  lowStockThreshold: number,
): Promise<JewelDto[]> {
  if (records.length === 0) {
    return [];
  }
  const names = await catalogLookup.getNamesMaps();
  return records.map((record) =>
    buildJewelEntity(record, names).toProjectionForRole(role, lowStockThreshold),
  );
}

export async function projectJewelsForPublicShowcase(
  records: JewelPersistenceRecord[],
  catalogLookup: CatalogLookupPort,
): Promise<PublicJewelShowcaseDto[]> {
  if (records.length === 0) {
    return [];
  }
  const names = await catalogLookup.getNamesMaps();
  return records.map((record) =>
    buildJewelEntity(record, names).toPublicShowcaseProjection(),
  );
}
