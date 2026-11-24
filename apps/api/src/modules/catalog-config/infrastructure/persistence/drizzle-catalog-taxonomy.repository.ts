import { Injectable } from '@nestjs/common';
import { and, asc, eq, ne, or, sql } from 'drizzle-orm';
import { NotFoundDomainException } from '../../../../common/domain/domain.exception';
import { DrizzleService } from '../../../../infrastructure/database/drizzle.service';
import {
  categories,
  materials,
} from '../../../../infrastructure/database/schema';
import {
  CatalogTaxonomyRepositoryPort,
  CreateCatalogRecordInput,
  UpdateCatalogRecordInput,
} from '../../application/ports/out/catalog-taxonomy-repository.port';
import {
  CatalogItemEntity,
  CatalogKind,
} from '../../domain/entities/catalog-item.entity';

type TaxonomyTable = typeof categories | typeof materials;

@Injectable()
export class DrizzleCatalogTaxonomyRepository extends CatalogTaxonomyRepositoryPort {
  constructor(private readonly drizzle: DrizzleService) {
    super();
  }

  private getTable(kind: CatalogKind): TaxonomyTable {
    return kind === 'category' ? categories : materials;
  }

  async findAll(
    kind: CatalogKind,
    activeOnly: boolean,
  ): Promise<CatalogItemEntity[]> {
    const table = this.getTable(kind);
    const rows = await this.drizzle.db
      .select()
      .from(table)
      .where(activeOnly ? eq(table.isActive, true) : undefined)
      .orderBy(asc(table.name));

    return rows.map((row) => new CatalogItemEntity(row));
  }

  async findById(
    kind: CatalogKind,
    id: string,
  ): Promise<CatalogItemEntity | null> {
    const table = this.getTable(kind);
    const [row] = await this.drizzle.db
      .select()
      .from(table)
      .where(eq(table.id, id))
      .limit(1);

    return row ? new CatalogItemEntity(row) : null;
  }

  async existsByNameOrSlug(
    kind: CatalogKind,
    name: string,
    slug: string,
    excludeId?: string,
  ): Promise<boolean> {
    const table = this.getTable(kind);
    const normalizedName = name.trim().toLowerCase();
    const matchCond = or(
      sql`LOWER(${table.name}) = ${normalizedName}`,
      eq(table.slug, slug),
    );
    const whereClause = excludeId
      ? and(matchCond, ne(table.id, excludeId))
      : matchCond;

    const [row] = await this.drizzle.db
      .select({ id: table.id })
      .from(table)
      .where(whereClause)
      .limit(1);

    return Boolean(row);
  }

  async create(
    kind: CatalogKind,
    input: CreateCatalogRecordInput,
  ): Promise<CatalogItemEntity> {
    const table = this.getTable(kind);
    const [created] = await this.drizzle.db
      .insert(table)
      .values({
        id: input.id,
        name: input.name,
        slug: input.slug,
        isActive: true,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to insert catalog item');
    }
    return new CatalogItemEntity(created);
  }

  async update(
    kind: CatalogKind,
    id: string,
    input: UpdateCatalogRecordInput,
  ): Promise<CatalogItemEntity> {
    const table = this.getTable(kind);
    const [updated] = await this.drizzle.db
      .update(table)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(table.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundDomainException('Elemento de catálogo no encontrado');
    }
    return new CatalogItemEntity(updated);
  }
}
