import { ValidationDomainException } from '../../../../common/domain/domain.exception';

export type JewelRole = 'ADMIN' | 'SELLER';
export type JewelStockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface JewelProps {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  categoryId: string;
  categoryName: string;
  materialId: string;
  materialName: string;
  weightGrams: number;
  arrivalPrice: number;
  salePrice: number;
  profit: number;
  imagePath: string | null;
  isPublished: boolean;
  stock: number;
  minStockAlert: number | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface JewelSellerProjection {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: { id: string; name: string };
  material: { id: string; name: string };
  weightGrams: number;
  salePrice: number;
  isPublished: boolean;
  imagePath: string | null;
  stock: number;
  minStockAlert: number | null;
  stockStatus: JewelStockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface JewelAdminProjection extends JewelSellerProjection {
  arrivalPrice: number;
  profit: number;
  marginPercent: number;
}

export interface PublicJewelShowcaseProjection {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: { id: string; name: string };
  material: { id: string; name: string };
  weightGrams: number;
  salePrice: number;
  imagePath: string | null;
  isAvailable: boolean;
  createdAt: string;
}

export type JewelProjection = JewelAdminProjection | JewelSellerProjection;

export function roundMoneyAmount(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundWeightGrams(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function computeJewelProfit(
  salePrice: number,
  arrivalPrice: number,
): number {
  return roundMoneyAmount(salePrice - arrivalPrice);
}

export class JewelEntity {
  constructor(private readonly props: JewelProps) {
    if (props.weightGrams <= 0) {
      throw new ValidationDomainException('El peso en gramos debe ser mayor a 0');
    }
    if (props.arrivalPrice < 0 || props.salePrice < 0) {
      throw new ValidationDomainException('Los precios no pueden ser negativos');
    }
    if (props.stock < 0) {
      throw new ValidationDomainException('El stock no puede ser negativo');
    }
  }

  get id(): string {
    return this.props.id;
  }

  get sku(): string {
    return this.props.sku;
  }

  get imagePath(): string | null {
    return this.props.imagePath;
  }

  get isPublished(): boolean {
    return this.props.isPublished;
  }

  get arrivalPrice(): number {
    return this.props.arrivalPrice;
  }

  get salePrice(): number {
    return this.props.salePrice;
  }

  get stock(): number {
    return this.props.stock;
  }

  getStockStatus(globalLowStockThreshold: number): JewelStockStatus {
    const effectiveThreshold =
      this.props.minStockAlert ?? globalLowStockThreshold;
    if (this.props.stock <= 0) {
      return 'OUT_OF_STOCK';
    }
    if (this.props.stock <= effectiveThreshold) {
      return 'LOW_STOCK';
    }
    return 'IN_STOCK';
  }

  toSellerProjection(globalLowStockThreshold: number): JewelSellerProjection {
    return {
      id: this.props.id,
      sku: this.props.sku,
      name: this.props.name,
      description: this.props.description,
      category: {
        id: this.props.categoryId,
        name: this.props.categoryName,
      },
      material: {
        id: this.props.materialId,
        name: this.props.materialName,
      },
      weightGrams: roundWeightGrams(this.props.weightGrams),
      salePrice: roundMoneyAmount(this.props.salePrice),
      isPublished: this.props.isPublished,
      imagePath: this.props.imagePath,
      stock: this.props.stock,
      minStockAlert: this.props.minStockAlert,
      stockStatus: this.getStockStatus(globalLowStockThreshold),
      createdAt: this.props.createdAt.toISOString(),
      updatedAt: this.props.updatedAt.toISOString(),
    };
  }

  toAdminProjection(globalLowStockThreshold: number): JewelAdminProjection {
    const base = this.toSellerProjection(globalLowStockThreshold);
    const marginPercent =
      this.props.salePrice > 0
        ? roundMoneyAmount(
            ((this.props.salePrice - this.props.arrivalPrice) /
              this.props.salePrice) *
              100,
          )
        : 0;
    return {
      ...base,
      arrivalPrice: roundMoneyAmount(this.props.arrivalPrice),
      profit: roundMoneyAmount(this.props.profit),
      marginPercent,
    };
  }

  toProjectionForRole(
    role: JewelRole,
    globalLowStockThreshold: number,
  ): JewelProjection {
    if (role === 'ADMIN') {
      return this.toAdminProjection(globalLowStockThreshold);
    }
    return this.toSellerProjection(globalLowStockThreshold);
  }

  canBePublishedInShowcase(): boolean {
    return (
      this.props.deletedAt === null &&
      this.props.isPublished === true &&
      this.props.stock > 0
    );
  }

  toPublicShowcaseProjection(): PublicJewelShowcaseProjection {
    return {
      id: this.props.id,
      sku: this.props.sku,
      name: this.props.name,
      description: this.props.description,
      category: {
        id: this.props.categoryId,
        name: this.props.categoryName,
      },
      material: {
        id: this.props.materialId,
        name: this.props.materialName,
      },
      weightGrams: roundWeightGrams(this.props.weightGrams),
      salePrice: roundMoneyAmount(this.props.salePrice),
      imagePath: this.props.imagePath,
      isAvailable: this.props.stock > 0,
      createdAt: this.props.createdAt.toISOString(),
    };
  }
}
