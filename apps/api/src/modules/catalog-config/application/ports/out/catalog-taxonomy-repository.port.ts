import {
  CatalogItemEntity,
  CatalogKind,
} from '../../../domain/entities/catalog-item.entity';

export interface CreateCatalogRecordInput {
  id: string;
  name: string;
  slug: string;
}

export interface UpdateCatalogRecordInput {
  name?: string;
  slug?: string;
  isActive?: boolean;
}

export abstract class CatalogTaxonomyRepositoryPort {
  abstract findAll(
    kind: CatalogKind,
    activeOnly: boolean,
  ): Promise<CatalogItemEntity[]>;
  abstract findById(
    kind: CatalogKind,
    id: string,
  ): Promise<CatalogItemEntity | null>;
  abstract existsByNameOrSlug(
    kind: CatalogKind,
    name: string,
    slug: string,
    excludeId?: string,
  ): Promise<boolean>;
  abstract create(
    kind: CatalogKind,
    input: CreateCatalogRecordInput,
  ): Promise<CatalogItemEntity>;
  abstract update(
    kind: CatalogKind,
    id: string,
    input: UpdateCatalogRecordInput,
  ): Promise<CatalogItemEntity>;
}
