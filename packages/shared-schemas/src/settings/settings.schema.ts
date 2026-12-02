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

export const WHATSAPP_PHONE_REGEX = /^[1-9]\d{7,14}$/;
export const MAX_WHATSAPP_TEMPLATE_LENGTH = 500;
export const DEFAULT_WHATSAPP_RESERVATION_TEMPLATE =
  'Hola {storeName}, deseo reservar e informarme sobre la pieza "{jewelName}" (Referencia: {sku}).';

export const WHATSAPP_TEMPLATE_PLACEHOLDERS = [
  { key: '{storeName}', label: 'Tienda' },
  { key: '{jewelName}', label: 'Nombre de joya' },
  { key: '{sku}', label: 'SKU' },
  { key: '{price}', label: 'Precio' },
  { key: '{material}', label: 'Material' },
  { key: '{category}', label: 'Categoría' },
  { key: '{weight}', label: 'Peso' },
] as const;

export interface WhatsappReservationMessageContext {
  storeName: string;
  jewelName: string;
  sku: string;
  price?: string;
  material?: string;
  category?: string;
  weight?: string;
}

export function sanitizeWhatsappPhoneDigits(raw: string): string {
  return raw.trim().replace(/[\s\-().]/g, '').replace(/^\+/, '');
}

export function normalizeWhatsappPhone(
  raw: string | null | undefined,
): string | null {
  if (!raw) {
    return null;
  }
  const digits = sanitizeWhatsappPhoneDigits(raw);
  if (!digits || !WHATSAPP_PHONE_REGEX.test(digits)) {
    return null;
  }
  return digits;
}

export function formatWhatsappPhoneDisplay(
  digits: string | null | undefined,
): string {
  const normalized = normalizeWhatsappPhone(digits);
  return normalized ? `+${normalized}` : '';
}

export function renderWhatsappReservationMessage(
  template: string | null | undefined,
  context: WhatsappReservationMessageContext,
): string {
  const effectiveTemplate =
    template && template.trim().length > 0
      ? template.trim()
      : DEFAULT_WHATSAPP_RESERVATION_TEMPLATE;

  const replacements: Record<string, string> = {
    '{storeName}': context.storeName,
    '{jewelName}': context.jewelName,
    '{sku}': context.sku,
    '{price}': context.price ?? '',
    '{material}': context.material ?? '',
    '{category}': context.category ?? '',
    '{weight}': context.weight ?? '',
  };

  return effectiveTemplate.replace(/\{[a-zA-Z0-9_]+\}/g, (token) =>
    Object.hasOwn(replacements, token) ? (replacements[token] ?? '') : token,
  );
}

export function buildWhatsappReservationUrl(params: {
  whatsappPhone?: string | null;
  template?: string | null;
  context: WhatsappReservationMessageContext;
}): string {
  const text = renderWhatsappReservationMessage(params.template, params.context);
  const phone = normalizeWhatsappPhone(params.whatsappPhone);
  const encodedText = encodeURIComponent(text);
  return phone
    ? `https://wa.me/${phone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

const whatsappPhoneField = z
  .union([z.string(), z.null()])
  .transform((value, ctx): string | null => {
    if (value === null) {
      return null;
    }
    const digits = sanitizeWhatsappPhoneDigits(value);
    if (digits.length === 0) {
      return null;
    }
    if (!WHATSAPP_PHONE_REGEX.test(digits)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Ingresa un número de WhatsApp válido con código de país (8 a 15 dígitos, ej. +591 71234567)',
      });
      return z.NEVER;
    }
    return digits;
  });

const whatsappMessageTemplateField = z
  .union([z.string(), z.null()])
  .transform((value, ctx): string | null => {
    if (value === null) {
      return null;
    }
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }
    if (trimmed.length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La plantilla de mensaje debe tener al menos 5 caracteres',
      });
      return z.NEVER;
    }
    if (trimmed.length > MAX_WHATSAPP_TEMPLATE_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `La plantilla no puede superar los ${MAX_WHATSAPP_TEMPLATE_LENGTH} caracteres`,
      });
      return z.NEVER;
    }
    return trimmed;
  });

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

export const updateWhatsappSettingsSchema = z
  .object({
    whatsappPhone: whatsappPhoneField,
    whatsappMessageTemplate: whatsappMessageTemplateField,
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
    whatsappPhone: whatsappPhoneField.optional(),
    whatsappMessageTemplate: whatsappMessageTemplateField.optional(),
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
export type UpdateWhatsappSettingsInput = z.infer<
  typeof updateWhatsappSettingsSchema
>;

export const operationalSettingsSchema = z.object({
  storeName: z.string(),
  currencyCode: z.string(),
  currencySymbol: z.string(),
  displayDecimals: z.number().int(),
  defaultProfitAmount: z.number(),
  lowStockThreshold: z.number().int(),
  whatsappPhone: z.string().nullable(),
  whatsappMessageTemplate: z.string().nullable(),
});

export const storeSettingsSchema = operationalSettingsSchema.extend({
  id: uuidSchema,
  updatedAt: z.string(),
});

export type UpdateStoreSettingsInput = z.infer<typeof updateStoreSettingsSchema>;
export type OperationalSettingsDto = z.infer<typeof operationalSettingsSchema>;
export type StoreSettingsDto = z.infer<typeof storeSettingsSchema>;
