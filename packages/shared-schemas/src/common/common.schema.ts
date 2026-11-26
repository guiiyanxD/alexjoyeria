import { z } from 'zod';

export const MAX_AVATAR_IMAGE_MB = 5;
export const MAX_AVATAR_IMAGE_BYTES = MAX_AVATAR_IMAGE_MB * 1024 * 1024;
export const MAX_JEWEL_IMAGE_MB = 15;
export const MAX_JEWEL_IMAGE_BYTES = MAX_JEWEL_IMAGE_MB * 1024 * 1024;

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function hasAtMostTwoDecimals(value: number): boolean {
  return (
    Number.isFinite(value) &&
    Math.abs(Math.round(value * 100) - value * 100) < 1e-6
  );
}

export const uuidSchema = z.string().uuid('Identificador UUID inválido');

export const idParamSchema = z.object({
  id: uuidSchema,
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const PASSWORD_POLICY_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

export const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no puede superar los 72 caracteres')
  .regex(
    PASSWORD_POLICY_REGEX,
    'La contraseña debe incluir al menos una letra y un número',
  );

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type PaginationMeta = z.infer<typeof paginationMetaSchema>;

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
  timestamp: string;
}
