import { CategoryDto, MaterialDto } from '@alex-joyeria/shared-schemas';
import { CatalogKind } from '../../../domain/entities/catalog-item.entity';

export interface CatalogMutationInput {
  name?: string;
  isActive?: boolean;
}

export abstract class ManageCatalogUseCasePort {
  abstract list(kind: CatalogKind, activeOnly: boolean): Promise<CategoryDto[]>;
  abstract create(kind: CatalogKind, name: string): Promise<CategoryDto>;
  abstract update(
    kind: CatalogKind,
    id: string,
    input: CatalogMutationInput,
  ): Promise<CategoryDto>;
}

export interface CatalogSelectionResult {
  category: CategoryDto;
  material: MaterialDto;
}

export interface CatalogNamesMaps {
  categories: Map<string, string>;
  materials: Map<string, string>;
}

export abstract class CatalogLookupPort {
  abstract resolveActiveCategoryAndMaterial(
    categoryId: string,
    materialId: string,
  ): Promise<CatalogSelectionResult>;
  abstract getNamesMaps(): Promise<CatalogNamesMaps>;
  abstract getActiveNamesMaps(): Promise<CatalogNamesMaps>;
}
