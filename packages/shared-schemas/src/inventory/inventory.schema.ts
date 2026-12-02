import { z } from 'zod';
import {
  paginationQuerySchema,
  roundMoney,
  uuidSchema,
} from '../common/common.schema.js';

export const INVENTORY_MOVEMENT_TYPES = [
  'INITIAL_LOAD',
  'RESTOCK',
  'ADJUSTMENT_IN',
  'ADJUSTMENT_OUT',
  'CORRECTION',
  'SALE',
  'SALE_VOID',
] as const;
export type InventoryMovementType = (typeof INVENTORY_MOVEMENT_TYPES)[number];

export const ADJUSTABLE_MOVEMENT_TYPES = [
  'RESTOCK',
  'ADJUSTMENT_IN',
  'ADJUSTMENT_OUT',
  'CORRECTION',
] as const;
export type AdjustableMovementType = (typeof ADJUSTABLE_MOVEMENT_TYPES)[number];

export const STOCK_STATUS_FILTERS = [
  'ALL',
  'IN_STOCK',
  'LOW_STOCK',
  'OUT_OF_STOCK',
] as const;
export type StockStatusFilter = (typeof STOCK_STATUS_FILTERS)[number];

export const PUBLICATION_STATUS_FILTERS = [
  'ALL',
  'PUBLISHED',
  'DRAFT',
] as const;
export type PublicationStatusFilter =
  (typeof PUBLICATION_STATUS_FILTERS)[number];

export const JEWEL_SORT_OPTIONS = [
  'newest',
  'stock_asc',
  'name_asc',
  'sale_price_desc',
  'sale_price_asc',
] as const;
export type JewelSortOption = (typeof JEWEL_SORT_OPTIONS)[number];

export type StockHealthStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export const skuSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z0-9][A-Z0-9-]{2,39}$/,
    'El SKU debe tener entre 3 y 40 caracteres alfanuméricos o guiones',
  );

const moneySchema = z
  .number()
  .finite('El monto debe ser un número válido')
  .min(0, 'El precio no puede ser negativo')
  .max(999999999.99, 'El monto excede el límite permitido');

const weightGramsSchema = z
  .number()
  .finite('El peso debe ser un número válido')
  .gt(0, 'El peso en gramos debe ser mayor a 0')
  .max(100000, 'El peso máximo permitido es 100,000 g');

export const createJewelSchema = z
  .object({
    sku: skuSchema.optional().or(z.literal('')).transform((v) => (v === '' ? undefined : v)),
    name: z
      .string()
      .trim()
      .min(2, 'El nombre de la joya debe tener al menos 2 caracteres')
      .max(160, 'El nombre no puede superar los 160 caracteres'),
    description: z
      .string()
      .trim()
      .max(2000, 'La descripción no puede superar los 2000 caracteres')
      .nullable()
      .optional(),
    categoryId: uuidSchema,
    materialId: uuidSchema,
    weightGrams: weightGramsSchema,
    arrivalPrice: moneySchema,
    salePrice: moneySchema,
    isPublished: z.boolean().default(true),
    initialStock: z
      .number()
      .int('El stock inicial debe ser un entero')
      .min(0, 'El stock inicial no puede ser negativo')
      .max(1000000),
    minStockAlert: z
      .number()
      .int('El stock mínimo debe ser un entero')
      .min(0, 'El stock mínimo no puede ser negativo')
      .max(100000)
      .nullable()
      .optional(),
  })
  .strict();

export const adminUpdateJewelSchema = z
  .object({
    sku: skuSchema.optional(),
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(160, 'El nombre no puede superar los 160 caracteres')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'La descripción no puede superar los 2000 caracteres')
      .nullable()
      .optional(),
    categoryId: uuidSchema.optional(),
    materialId: uuidSchema.optional(),
    weightGrams: weightGramsSchema.optional(),
    arrivalPrice: moneySchema.optional(),
    salePrice: moneySchema.optional(),
    isPublished: z.boolean().optional(),
    minStockAlert: z
      .number()
      .int('El stock mínimo debe ser un entero')
      .min(0)
      .max(100000)
      .nullable()
      .optional(),
  })
  .strict();

export const sellerUpdateJewelSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(160, 'El nombre no puede superar los 160 caracteres')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'La descripción no puede superar los 2000 caracteres')
      .nullable()
      .optional(),
    categoryId: uuidSchema.optional(),
    materialId: uuidSchema.optional(),
    weightGrams: weightGramsSchema.optional(),
    isPublished: z.boolean().optional(),
  })
  .strict();

export const bulkPublishJewelsSchema = z
  .object({
    ids: z
      .array(uuidSchema)
      .min(1, 'Debes seleccionar al menos una joya')
      .max(200, 'Máximo 200 joyas por lote'),
    isPublished: z.boolean(),
  })
  .strict();

export const togglePublishJewelSchema = z
  .object({
    isPublished: z.boolean(),
  })
  .strict();

export const adjustStockSchema = z
  .object({
    type: z.enum(ADJUSTABLE_MOVEMENT_TYPES),
    quantityDelta: z
      .number()
      .int('La cantidad debe ser un número entero')
      .refine((v) => v !== 0, {
        message: 'La variación de stock no puede ser 0',
      }),
    reason: z
      .string()
      .trim()
      .min(3, 'Indica un motivo de al menos 3 caracteres')
      .max(240, 'El motivo no puede superar los 240 caracteres'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      (data.type === 'RESTOCK' || data.type === 'ADJUSTMENT_IN') &&
      data.quantityDelta <= 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Un ingreso o ajuste positivo debe ser mayor a 0',
        path: ['quantityDelta'],
      });
    }
    if (data.type === 'ADJUSTMENT_OUT' && data.quantityDelta >= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Una salida de inventario debe ser un delta negativo',
        path: ['quantityDelta'],
      });
    }
  });

export const jewelQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  categoryId: uuidSchema.optional(),
  materialId: uuidSchema.optional(),
  stockStatus: z.enum(STOCK_STATUS_FILTERS).default('ALL'),
  publicationStatus: z.enum(PUBLICATION_STATUS_FILTERS).default('ALL'),
  sortBy: z.enum(JEWEL_SORT_OPTIONS).default('newest'),
});

const jewelRelationSummarySchema = z.object({
  id: uuidSchema,
  name: z.string(),
});

export const jewelSellerResponseSchema = z.object({
  id: uuidSchema,
  sku: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  category: jewelRelationSummarySchema,
  material: jewelRelationSummarySchema,
  weightGrams: z.number(),
  salePrice: z.number(),
  isPublished: z.boolean(),
  imagePath: z.string().nullable(),
  stock: z.number().int(),
  minStockAlert: z.number().int().nullable(),
  stockStatus: z.enum(['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK']),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const jewelAdminResponseSchema = jewelSellerResponseSchema.extend({
  arrivalPrice: z.number(),
  profit: z.number(),
  marginPercent: z.number(),
});

export const inventoryMovementResponseSchema = z.object({
  id: uuidSchema,
  branchId: uuidSchema,
  jewelId: uuidSchema,
  type: z.enum(INVENTORY_MOVEMENT_TYPES),
  quantityDelta: z.number().int(),
  previousStock: z.number().int(),
  newStock: z.number().int(),
  reason: z.string().nullable(),
  user: z.object({
    id: uuidSchema,
    fullName: z.string(),
  }),
  createdAt: z.string(),
});

export const PUBLIC_SHOWCASE_SORT_OPTIONS = [
  'newest',
  'name_asc',
  'sale_price_desc',
  'sale_price_asc',
] as const;
export type PublicShowcaseSortOption =
  (typeof PUBLIC_SHOWCASE_SORT_OPTIONS)[number];

export const publicShowcaseQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  categoryId: uuidSchema.optional(),
  materialId: uuidSchema.optional(),
  sortBy: z.enum(PUBLIC_SHOWCASE_SORT_OPTIONS).default('newest'),
});

export const publicJewelShowcaseDtoSchema = z.object({
  id: uuidSchema,
  sku: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  category: jewelRelationSummarySchema,
  material: jewelRelationSummarySchema,
  weightGrams: z.number(),
  salePrice: z.number(),
  imagePath: z.string().nullable(),
  isAvailable: z.boolean(),
  createdAt: z.string(),
});

export const publicShowcaseConfigDtoSchema = z.object({
  storeName: z.string(),
  currencySymbol: z.string(),
  currencyCode: z.string(),
  displayDecimals: z.number().int(),
  whatsappPhone: z.string().nullable(),
  whatsappMessageTemplate: z.string().nullable(),
  categories: z.array(jewelRelationSummarySchema),
  materials: z.array(jewelRelationSummarySchema),
});

export function roundWeight(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function calculateProfit(salePrice: number, arrivalPrice: number): number {
  return roundMoney(salePrice - arrivalPrice);
}

export function calculateSuggestedSalePrice(
  arrivalPrice: number,
  defaultProfitAmount: number,
): number {
  return roundMoney(arrivalPrice + defaultProfitAmount);
}

export function calculateMarginPercent(
  salePrice: number,
  arrivalPrice: number,
): number {
  if (salePrice <= 0) {
    return 0;
  }
  return roundMoney(((salePrice - arrivalPrice) / salePrice) * 100);
}

export function computeStockStatus(
  stock: number,
  effectiveThreshold: number,
): StockHealthStatus {
  if (stock <= 0) {
    return 'OUT_OF_STOCK';
  }
  if (stock <= effectiveThreshold) {
    return 'LOW_STOCK';
  }
  return 'IN_STOCK';
}

export function formatCurrencyDisplay(
  amount: number,
  currencySymbol = '$',
  displayDecimals = 0,
): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: displayDecimals,
    maximumFractionDigits: displayDecimals,
  }).format(amount);
  return `${currencySymbol}${formatted}`;
}

export type CreateJewelInput = z.infer<typeof createJewelSchema>;
export type AdminUpdateJewelInput = z.infer<typeof adminUpdateJewelSchema>;
export type SellerUpdateJewelInput = z.infer<typeof sellerUpdateJewelSchema>;
export type BulkPublishJewelsInput = z.infer<typeof bulkPublishJewelsSchema>;
export type TogglePublishJewelInput = z.infer<typeof togglePublishJewelSchema>;
export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type JewelQueryInput = z.infer<typeof jewelQuerySchema>;
export type PublicShowcaseQueryInput = z.infer<typeof publicShowcaseQuerySchema>;
export type PublicJewelShowcaseDto = z.infer<typeof publicJewelShowcaseDtoSchema>;
export type PublicShowcaseConfigDto = z.infer<typeof publicShowcaseConfigDtoSchema>;
export type JewelSellerDto = z.infer<typeof jewelSellerResponseSchema>;
export type JewelAdminDto = z.infer<typeof jewelAdminResponseSchema>;
export type JewelDto = JewelAdminDto | JewelSellerDto;
export type InventoryMovementDto = z.infer<typeof inventoryMovementResponseSchema>;
