import { Injectable } from '@nestjs/common';
import { CategoryDto } from '@alex-joyeria/shared-schemas';
import {
  ConflictDomainException,
  NotFoundDomainException,
  UnprocessableDomainException,
  ValidationDomainException,
} from '../../../../common/domain/domain.exception';
import { generateUuidV7 } from '../../../../common/domain/uuid';
import {
  CatalogLookupPort,
  CatalogMutationInput,
  CatalogNamesMaps,
  CatalogSelectionResult,
  ManageCatalogUseCasePort,
} from '../ports/in/catalog-config.use-cases.port';
import { CatalogTaxonomyRepositoryPort } from '../ports/out/catalog-taxonomy-repository.port';
import {
  CatalogKind,
  slugifyCatalogName,
} from '../../domain/entities/catalog-item.entity';

@Injectable()
export class ManageCatalogUseCase
  extends ManageCatalogUseCasePort
  implements CatalogLookupPort
{
  constructor(private readonly repo: CatalogTaxonomyRepositoryPort) {
    super();
  }

  async list(kind: CatalogKind, activeOnly: boolean): Promise<CategoryDto[]> {
    const items = await this.repo.findAll(kind, activeOnly);
    return items.map((item) => item.toDto());
  }

  async create(kind: CatalogKind, name: string): Promise<CategoryDto> {
    const slug = slugifyCatalogName(name);
    if (!slug) {
      throw new ValidationDomainException(
        'El nombre debe contener caracteres alfanuméricos válidos',
      );
    }

    const exists = await this.repo.existsByNameOrSlug(kind, name, slug);
    if (exists) {
      throw new ConflictDomainException(
        kind === 'category'
          ? 'Ya existe una categoría con ese nombre'
          : 'Ya existe un material con ese nombre',
        'CATALOG_ITEM_EXISTS',
      );
    }

    const created = await this.repo.create(kind, {
      id: generateUuidV7(),
      name,
      slug,
    });
    return created.toDto();
  }

  async update(
    kind: CatalogKind,
    id: string,
    input: CatalogMutationInput,
  ): Promise<CategoryDto> {
    const existing = await this.repo.findById(kind, id);
    if (!existing) {
      throw new NotFoundDomainException(
        kind === 'category'
          ? 'Categoría no encontrada'
          : 'Material no encontrado',
      );
    }

    let slug: string | undefined;
    if (input.name !== undefined) {
      slug = slugifyCatalogName(input.name);
      if (!slug) {
        throw new ValidationDomainException(
          'El nombre debe contener caracteres alfanuméricos válidos',
        );
      }
      const duplicate = await this.repo.existsByNameOrSlug(
        kind,
        input.name,
        slug,
        id,
      );
      if (duplicate) {
        throw new ConflictDomainException(
          kind === 'category'
            ? 'Ya existe una categoría con ese nombre'
            : 'Ya existe un material con ese nombre',
          'CATALOG_ITEM_EXISTS',
        );
      }
    }

    const updated = await this.repo.update(kind, id, {
      name: input.name,
      slug,
      isActive: input.isActive,
    });
    return updated.toDto();
  }

  async resolveActiveCategoryAndMaterial(
    categoryId: string,
    materialId: string,
  ): Promise<CatalogSelectionResult> {
    const [category, material] = await Promise.all([
      this.repo.findById('category', categoryId),
      this.repo.findById('material', materialId),
    ]);

    if (!category || !category.isActive) {
      throw new UnprocessableDomainException(
        'La categoría seleccionada no existe o está inactiva',
        'INVALID_CATEGORY',
      );
    }
    if (!material || !material.isActive) {
      throw new UnprocessableDomainException(
        'El material seleccionado no existe o está inactivo',
        'INVALID_MATERIAL',
      );
    }

    return {
      category: category.toDto(),
      material: material.toDto(),
    };
  }

  async getNamesMaps(): Promise<CatalogNamesMaps> {
    const [allCategories, allMaterials] = await Promise.all([
      this.repo.findAll('category', false),
      this.repo.findAll('material', false),
    ]);
    return {
      categories: new Map(allCategories.map((c) => [c.id, c.name])),
      materials: new Map(allMaterials.map((m) => [m.id, m.name])),
    };
  }

  async getActiveNamesMaps(): Promise<CatalogNamesMaps> {
    const [activeCategories, activeMaterials] = await Promise.all([
      this.repo.findAll('category', true),
      this.repo.findAll('material', true),
    ]);
    return {
      categories: new Map(activeCategories.map((c) => [c.id, c.name])),
      materials: new Map(activeMaterials.map((m) => [m.id, m.name])),
    };
  }
}
