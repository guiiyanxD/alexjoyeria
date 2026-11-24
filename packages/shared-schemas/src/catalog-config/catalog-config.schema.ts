import { z } from 'zod';
import { uuidSchema } from '../common/common.schema.js';

const catalogNameSchema = z
  .string()
  .trim()
  .min(2, 'El nombre debe tener al menos 2 caracteres')
  .max(80, 'El nombre no puede superar los 80 caracteres');

export const createCategorySchema = z
  .object({
    name: catalogNameSchema,
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: catalogNameSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => data.name !== undefined || data.isActive !== undefined,
    { message: 'Debes enviar al menos un campo a actualizar' },
  );

export const categorySchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createMaterialSchema = z
  .object({
    name: catalogNameSchema,
  })
  .strict();

export const updateMaterialSchema = z
  .object({
    name: catalogNameSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => data.name !== undefined || data.isActive !== undefined,
    { message: 'Debes enviar al menos un campo a actualizar' },
  );

export const materialSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  slug: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryDto = z.infer<typeof categorySchema>;

export type CreateMaterialInput = z.infer<typeof createMaterialSchema>;
export type UpdateMaterialInput = z.infer<typeof updateMaterialSchema>;
export type MaterialDto = z.infer<typeof materialSchema>;
