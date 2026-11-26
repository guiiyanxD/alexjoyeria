import { z } from 'zod';
import {
  hasAtMostTwoDecimals,
  paginationQuerySchema,
  roundMoney,
  uuidSchema,
} from '../common/common.schema.js';

export const PAYMENT_METHODS = ['CASH'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_CURRENCIES = ['USD', 'BOB'] as const;
export type PaymentCurrency = (typeof PAYMENT_CURRENCIES)[number];

export const SALE_STATUSES = ['COMPLETED', 'VOIDED'] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

export const SALE_STATUS_FILTERS = ['ALL', 'COMPLETED', 'VOIDED'] as const;
export type SaleStatusFilter = (typeof SALE_STATUS_FILTERS)[number];

export const roundMoney2 = roundMoney;

const twoDecimalNonNegativeMoneySchema = z
  .number()
  .finite('El monto debe ser un número válido')
  .min(0, 'El monto no puede ser negativo')
  .max(999999999.99, 'El monto excede el límite permitido')
  .refine(hasAtMostTwoDecimals, 'El monto permite como máximo 2 decimales');

export const exchangeRateSchema = z
  .number()
  .finite('El tipo de cambio debe ser un número válido')
  .gt(0, 'El tipo de cambio debe ser mayor a 0')
  .max(1000000, 'El tipo de cambio excede el límite permitido')
  .refine(
    hasAtMostTwoDecimals,
    'El tipo de cambio permite como máximo 2 decimales',
  );

export const saleItemInputSchema = z
  .object({
    jewelId: uuidSchema,
    quantity: z
      .number()
      .int('La cantidad debe ser un número entero')
      .min(1, 'La cantidad mínima por joya es 1')
      .max(10000, 'Cantidad máxima excedida'),
    unitDiscount: twoDecimalNonNegativeMoneySchema.default(0),
  })
  .strict();

export const createSaleSchema = z
  .object({
    idempotencyKey: uuidSchema,
    isCasualCustomer: z.boolean().default(false),
    customerName: z
      .string()
      .trim()
      .max(150, 'El nombre no puede superar los 150 caracteres')
      .nullable()
      .optional(),
    customerPhone: z
      .string()
      .trim()
      .max(40, 'El teléfono no puede superar los 40 caracteres')
      .nullable()
      .optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).default('CASH'),
    paymentCurrency: z.enum(PAYMENT_CURRENCIES).default('USD'),
    exchangeRate: exchangeRateSchema.nullable().optional(),
    amountTendered: twoDecimalNonNegativeMoneySchema,
    items: z
      .array(saleItemInputSchema)
      .min(1, 'Agrega al menos una joya al ticket de venta')
      .max(100, 'No puedes incluir más de 100 líneas en una sola venta'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!data.isCasualCustomer) {
      if (!data.customerName || data.customerName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Ingresa el nombre del cliente o selecciona Comprador casual',
          path: ['customerName'],
        });
      }
      if (!data.customerPhone || data.customerPhone.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Ingresa el teléfono del cliente o selecciona Comprador casual',
          path: ['customerPhone'],
        });
      }
    }

    if (
      data.paymentCurrency === 'BOB' &&
      (data.exchangeRate === null || data.exchangeRate === undefined)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ingresa el tipo de cambio del día para cobrar en Bs',
        path: ['exchangeRate'],
      });
    }

    const seen = new Set<string>();
    for (const item of data.items) {
      if (seen.has(item.jewelId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'No repitas la misma joya en líneas separadas; ajusta la cantidad',
          path: ['items'],
        });
        break;
      }
      seen.add(item.jewelId);
    }
  });

export const voidSaleSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(3, 'Indica el motivo de anulación (mínimo 3 caracteres)')
      .max(240, 'El motivo no puede superar los 240 caracteres'),
  })
  .strict();

export const saleQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(SALE_STATUS_FILTERS).default('ALL'),
  sellerId: uuidSchema.optional(),
});

export interface SaleActorDto {
  id: string;
  fullName: string;
}

export interface SaleItemSellerDto {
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

export interface SaleItemAdminDto extends SaleItemSellerDto {
  unitArrivalPrice: number;
  lineProfit: number;
}

export interface SaleSellerDto {
  id: string;
  saleNumber: string;
  status: SaleStatus;
  seller: SaleActorDto;
  isCasualCustomer: boolean;
  customerName: string;
  customerPhone: string | null;
  paymentMethod: PaymentMethod;
  paymentCurrency: PaymentCurrency;
  exchangeRate: number | null;
  subtotalAmount: number;
  discountTotalAmount: number;
  totalAmount: number;
  paidTotalAmount: number;
  amountTendered: number;
  changeAmount: number;
  voidedAt: string | null;
  voidedBy: SaleActorDto | null;
  voidReason: string | null;
  createdAt: string;
  items: SaleItemSellerDto[];
}

export interface SaleAdminDto extends Omit<SaleSellerDto, 'items'> {
  totalArrivalCost: number;
  totalProfit: number;
  marginPercent: number;
  items: SaleItemAdminDto[];
}

export type SaleDto = SaleSellerDto | SaleAdminDto;

export type SaleItemInput = z.infer<typeof saleItemInputSchema>;
export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type VoidSaleInput = z.infer<typeof voidSaleSchema>;
export type SaleQueryInput = z.infer<typeof saleQuerySchema>;
