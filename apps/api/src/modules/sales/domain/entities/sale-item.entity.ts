import {
  UnprocessableDomainException,
  ValidationDomainException,
} from '../../../../common/domain/domain.exception';
import { roundToTwoDecimals } from '../utils/money';

export interface SaleItemProps {
  id: string;
  saleId: string;
  jewelId: string;
  jewelSku: string;
  jewelName: string;
  categoryName: string;
  materialName: string;
  weightGrams: number;
  quantity: number;
  officialUnitPrice: number;
  unitDiscount: number;
  unitPrice: number;
  unitArrivalPrice: number;
  lineTotal: number;
  lineProfit: number;
}

export interface SaleItemSellerProjection {
  id: string;
  jewelId: string;
  jewelSku: string;
  jewelName: string;
  categoryName: string;
  materialName: string;
  weightGrams: number;
  quantity: number;
  officialUnitPrice: number;
  unitDiscount: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SaleItemAdminProjection extends SaleItemSellerProjection {
  unitArrivalPrice: number;
  lineProfit: number;
}

export class SaleItemEntity {
  constructor(public readonly props: SaleItemProps) {
    if (!Number.isInteger(props.quantity) || props.quantity < 1) {
      throw new ValidationDomainException(
        'La cantidad vendida debe ser al menos 1 unidad',
      );
    }
    if (props.unitDiscount < 0 || props.unitPrice < 0) {
      throw new ValidationDomainException(
        'Los precios y descuentos de venta no pueden ser negativos',
      );
    }
  }

  static createFromPricing(input: {
    id: string;
    saleId: string;
    jewelId: string;
    jewelSku: string;
    jewelName: string;
    categoryName: string;
    materialName: string;
    weightGrams: number;
    quantity: number;
    officialUnitPrice: number;
    unitDiscount: number;
    unitArrivalPrice: number;
    actorRole: 'ADMIN' | 'SELLER';
  }): SaleItemEntity {
    const normalizedDiscount = roundToTwoDecimals(input.unitDiscount);
    if (normalizedDiscount < 0) {
      throw new ValidationDomainException(
        `El descuento para ${input.jewelSku} no puede ser negativo`,
      );
    }
    if (normalizedDiscount > input.officialUnitPrice + 1e-6) {
      throw new UnprocessableDomainException(
        `El descuento aplicado a ${input.jewelSku} no puede superar su precio de venta`,
        'DISCOUNT_EXCEEDS_PRICE',
      );
    }

    const finalUnitPrice = roundToTwoDecimals(
      input.officialUnitPrice - normalizedDiscount,
    );

    if (finalUnitPrice + 1e-6 < input.unitArrivalPrice) {
      const message =
        input.actorRole === 'ADMIN'
          ? `El precio con descuento de ${input.jewelSku} (${finalUnitPrice.toFixed(2)}) no puede ser menor al precio de llegada (${input.unitArrivalPrice.toFixed(2)})`
          : `El descuento aplicado a ${input.jewelSku} excede el margen mínimo permitido por la tienda`;
      throw new UnprocessableDomainException(message, 'BELOW_ARRIVAL_PRICE');
    }

    const lineTotal = roundToTwoDecimals(finalUnitPrice * input.quantity);
    const lineProfit = roundToTwoDecimals(
      (finalUnitPrice - input.unitArrivalPrice) * input.quantity,
    );

    return new SaleItemEntity({
      id: input.id,
      saleId: input.saleId,
      jewelId: input.jewelId,
      jewelSku: input.jewelSku,
      jewelName: input.jewelName,
      categoryName: input.categoryName,
      materialName: input.materialName,
      weightGrams: input.weightGrams,
      quantity: input.quantity,
      officialUnitPrice: roundToTwoDecimals(input.officialUnitPrice),
      unitDiscount: normalizedDiscount,
      unitPrice: finalUnitPrice,
      unitArrivalPrice: roundToTwoDecimals(input.unitArrivalPrice),
      lineTotal,
      lineProfit,
    });
  }

  toSellerProjection(): SaleItemSellerProjection {
    return {
      id: this.props.id,
      jewelId: this.props.jewelId,
      jewelSku: this.props.jewelSku,
      jewelName: this.props.jewelName,
      categoryName: this.props.categoryName,
      materialName: this.props.materialName,
      weightGrams: this.props.weightGrams,
      quantity: this.props.quantity,
      officialUnitPrice: this.props.officialUnitPrice,
      unitDiscount: this.props.unitDiscount,
      unitPrice: this.props.unitPrice,
      lineTotal: this.props.lineTotal,
    };
  }

  toAdminProjection(): SaleItemAdminProjection {
    return {
      ...this.toSellerProjection(),
      unitArrivalPrice: this.props.unitArrivalPrice,
      lineProfit: this.props.lineProfit,
    };
  }
}
