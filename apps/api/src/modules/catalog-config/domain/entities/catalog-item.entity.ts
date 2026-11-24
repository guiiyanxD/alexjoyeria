import { CategoryDto } from '@alex-joyeria/shared-schemas';

export type CatalogKind = 'category' | 'material';

export interface CatalogItemProps {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function slugifyCatalogName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export class CatalogItemEntity {
  constructor(private readonly props: CatalogItemProps) {}

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  toDto(): CategoryDto {
    return {
      id: this.props.id,
      name: this.props.name,
      slug: this.props.slug,
      isActive: this.props.isActive,
      createdAt: this.props.createdAt.toISOString(),
      updatedAt: this.props.updatedAt.toISOString(),
    };
  }
}
