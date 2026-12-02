import type {
  OperationalSettingsDto,
  StoreSettingsDto,
} from '@alex-joyeria/shared-schemas';

export interface StoreSettingsProps {
  id: string;
  storeName: string;
  currencyCode: string;
  currencySymbol: string;
  displayDecimals: number;
  defaultProfitAmount: number;
  lowStockThreshold: number;
  whatsappPhone: string | null;
  whatsappMessageTemplate: string | null;
  updatedAt: Date;
}

export class StoreSettingsEntity {
  constructor(private readonly props: StoreSettingsProps) {}

  get id(): string {
    return this.props.id;
  }

  toDto(): StoreSettingsDto {
    return {
      id: this.props.id,
      storeName: this.props.storeName,
      currencyCode: this.props.currencyCode,
      currencySymbol: this.props.currencySymbol,
      displayDecimals: this.props.displayDecimals,
      defaultProfitAmount: this.props.defaultProfitAmount,
      lowStockThreshold: this.props.lowStockThreshold,
      whatsappPhone: this.props.whatsappPhone,
      whatsappMessageTemplate: this.props.whatsappMessageTemplate,
      updatedAt: this.props.updatedAt.toISOString(),
    };
  }

  toOperationalDto(): OperationalSettingsDto {
    return {
      storeName: this.props.storeName,
      currencyCode: this.props.currencyCode,
      currencySymbol: this.props.currencySymbol,
      displayDecimals: this.props.displayDecimals,
      defaultProfitAmount: this.props.defaultProfitAmount,
      lowStockThreshold: this.props.lowStockThreshold,
      whatsappPhone: this.props.whatsappPhone,
      whatsappMessageTemplate: this.props.whatsappMessageTemplate,
    };
  }
}
