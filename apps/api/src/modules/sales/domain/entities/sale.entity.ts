import {
  DomainPaymentCurrency,
} from '../strategies/currency-conversion.strategy';
import { DomainPaymentMethod } from '../strategies/payment-method.strategy';
import {
  SaleItemAdminProjection,
  SaleItemEntity,
  SaleItemSellerProjection,
} from './sale-item.entity';
import { roundToTwoDecimals } from '../utils/money';

export type DomainSaleStatus = 'COMPLETED' | 'VOIDED';

export interface SaleActorInfo {
  id: string;
  fullName: string;
}

export interface SaleProps {
  id: string;
  branchId: string;
  sellerId: string;
  sellerName: string;
  saleNumber: string;
  idempotencyKey: string;
  status: DomainSaleStatus;
  isCasualCustomer: boolean;
  customerName: string;
  customerPhone: string | null;
  paymentMethod: DomainPaymentMethod;
  paymentCurrency: DomainPaymentCurrency;
  exchangeRate: number | null;
  subtotalAmount: number;
  discountTotalAmount: number;
  totalAmount: number;
  totalArrivalCost: number;
  totalProfit: number;
  paidTotalAmount: number;
  amountTendered: number;
  changeAmount: number;
  voidedAt: Date | null;
  voidedById: string | null;
  voidedByName: string | null;
  voidReason: string | null;
  createdAt: Date;
  items: SaleItemEntity[];
}

export interface SaleSellerProjection {
  id: string;
  saleNumber: string;
  status: DomainSaleStatus;
  seller: SaleActorInfo;
  isCasualCustomer: boolean;
  customerName: string;
  customerPhone: string | null;
  paymentMethod: DomainPaymentMethod;
  paymentCurrency: DomainPaymentCurrency;
  exchangeRate: number | null;
  subtotalAmount: number;
  discountTotalAmount: number;
  totalAmount: number;
  paidTotalAmount: number;
  amountTendered: number;
  changeAmount: number;
  voidedAt: string | null;
  voidedBy: SaleActorInfo | null;
  voidReason: string | null;
  createdAt: string;
  items: SaleItemSellerProjection[];
}

export interface SaleAdminProjection extends Omit<SaleSellerProjection, 'items'> {
  totalArrivalCost: number;
  totalProfit: number;
  marginPercent: number;
  items: SaleItemAdminProjection[];
}

export class SaleEntity {
  constructor(public readonly props: SaleProps) {}

  get marginPercent(): number {
    if (this.props.totalAmount <= 0) {
      return 0;
    }
    return roundToTwoDecimals(
      (this.props.totalProfit / this.props.totalAmount) * 100,
    );
  }

  toSellerProjection(): SaleSellerProjection {
    return {
      id: this.props.id,
      saleNumber: this.props.saleNumber,
      status: this.props.status,
      seller: {
        id: this.props.sellerId,
        fullName: this.props.sellerName,
      },
      isCasualCustomer: this.props.isCasualCustomer,
      customerName: this.props.customerName,
      customerPhone: this.props.customerPhone,
      paymentMethod: this.props.paymentMethod,
      paymentCurrency: this.props.paymentCurrency,
      exchangeRate: this.props.exchangeRate,
      subtotalAmount: this.props.subtotalAmount,
      discountTotalAmount: this.props.discountTotalAmount,
      totalAmount: this.props.totalAmount,
      paidTotalAmount: this.props.paidTotalAmount,
      amountTendered: this.props.amountTendered,
      changeAmount: this.props.changeAmount,
      voidedAt: this.props.voidedAt ? this.props.voidedAt.toISOString() : null,
      voidedBy:
        this.props.voidedById && this.props.voidedByName
          ? { id: this.props.voidedById, fullName: this.props.voidedByName }
          : null,
      voidReason: this.props.voidReason,
      createdAt: this.props.createdAt.toISOString(),
      items: this.props.items.map((item) => item.toSellerProjection()),
    };
  }

  toAdminProjection(): SaleAdminProjection {
    return {
      ...this.toSellerProjection(),
      totalArrivalCost: this.props.totalArrivalCost,
      totalProfit: this.props.totalProfit,
      marginPercent: this.marginPercent,
      items: this.props.items.map((item) => item.toAdminProjection()),
    };
  }

  toProjectionForRole(
    role: 'ADMIN' | 'SELLER',
  ): SaleSellerProjection | SaleAdminProjection {
    return role === 'ADMIN'
      ? this.toAdminProjection()
      : this.toSellerProjection();
  }
}
