import { z } from 'zod';
import { uuidSchema } from '../common/common.schema.js';

const storeNameField = z
  .string()
  .trim()
  .min(2, 'El nombre de la tienda debe tener al menos 2 caracteres')
  .max(120, 'El nombre de la tienda no puede superar los 120 caracteres');

const currencyCodeField = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, 'Código de moneda inválido')
  .max(10, 'El código de moneda no puede superar 10 caracteres');

const currencySymbolField = z
  .string()
  .trim()
  .min(1, 'Ingresa el símbolo de moneda')
  .max(10, 'El símbolo no puede superar 10 caracteres');

const displayDecimalsField = z
  .number()
  .int('Los decimales deben ser un número entero')
  .min(0)
  .max(2);

const defaultProfitAmountField = z
  .number()
  .finite('La ganancia por defecto debe ser un número válido')
  .min(0, 'La ganancia por defecto no puede ser negativa')
  .max(999999999, 'Valor demasiado alto');

const lowStockThresholdField = z
  .number()
  .int('El umbral de stock bajo debe ser un número entero')
  .min(0, 'El umbral no puede ser negativo')
  .max(10000);

export const updateFinancialSettingsSchema = z
  .object({
    currencyCode: currencyCodeField,
    currencySymbol: currencySymbolField,
    displayDecimals: displayDecimalsField,
    defaultProfitAmount: defaultProfitAmountField,
  })
  .strict();

export const updateOperationalSettingsSchema = z
  .object({
    storeName: storeNameField,
    lowStockThreshold: lowStockThresholdField,
  })
  .strict();

export const updateStoreSettingsSchema = z
  .object({
    storeName: storeNameField.optional(),
    currencyCode: currencyCodeField.optional(),
    currencySymbol: currencySymbolField.optional(),
    displayDecimals: displayDecimalsField.optional(),
    defaultProfitAmount: defaultProfitAmountField.optional(),
    lowStockThreshold: lowStockThresholdField.optional(),
  })
  .strict()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    'Debes proporcionar al menos un parámetro para actualizar',
  );

export type UpdateFinancialSettingsInput = z.infer<
  typeof updateFinancialSettingsSchema
>;
export type UpdateOperationalSettingsInput = z.infer<
  typeof updateOperationalSettingsSchema
>;

export const operationalSettingsSchema = z.object({
  storeName: z.string(),
  currencyCode: z.string(),
  currencySymbol: z.string(),
  displayDecimals: z.number().int(),
  defaultProfitAmount: z.number(),
  lowStockThreshold: z.number().int(),
});

export const storeSettingsSchema = operationalSettingsSchema.extend({
  id: uuidSchema,
  updatedAt: z.string(),
});

export type UpdateStoreSettingsInput = z.infer<typeof updateStoreSettingsSchema>;
export type OperationalSettingsDto = z.infer<typeof operationalSettingsSchema>;
export type StoreSettingsDto = z.infer<typeof storeSettingsSchema>;
