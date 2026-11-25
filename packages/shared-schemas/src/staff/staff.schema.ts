import { z } from 'zod';
import {
  paginationQuerySchema,
  passwordSchema,
  uuidSchema,
} from '../common/common.schema.js';
import { userRoleSchema } from '../auth/auth.schema.js';

export const createStaffSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido')
      .max(255, 'El correo no puede superar los 255 caracteres'),
    fullName: z
      .string()
      .trim()
      .min(2, 'El nombre completo debe tener al menos 2 caracteres')
      .max(150, 'El nombre completo no puede superar los 150 caracteres'),
    phone: z
      .string()
      .trim()
      .max(40, 'El teléfono no puede superar los 40 caracteres')
      .nullable()
      .optional(),
    role: userRoleSchema,
    initialPassword: passwordSchema,
  })
  .strict();

export const toggleStaffStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const resetStaffPasswordSchema = z
  .object({
    temporaryPassword: passwordSchema,
  })
  .strict();

export const updateOwnPersonalInfoSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'El nombre completo debe tener al menos 2 caracteres')
      .max(150, 'El nombre completo no puede superar los 150 caracteres'),
    phone: z
      .string()
      .trim()
      .max(40, 'El teléfono no puede superar los 40 caracteres')
      .nullable()
      .optional(),
  })
  .strict();

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Ingresa tu contraseña actual para cambiarla'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirma tu nueva contraseña'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Las contraseñas no coinciden',
        path: ['confirmPassword'],
      });
    }
  });

export const updateOwnProfileSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'El nombre completo debe tener al menos 2 caracteres')
      .max(150, 'El nombre completo no puede superar los 150 caracteres')
      .optional(),
    phone: z
      .string()
      .trim()
      .max(40, 'El teléfono no puede superar los 40 caracteres')
      .nullable()
      .optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: passwordSchema.optional(),
    confirmPassword: z.string().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const hasPersonalUpdate =
      data.fullName !== undefined || data.phone !== undefined;
    const wantsPasswordChange = Boolean(
      data.currentPassword || data.newPassword || data.confirmPassword,
    );

    if (!hasPersonalUpdate && !wantsPasswordChange) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Debes enviar al menos un dato personal o cambio de contraseña',
      });
      return;
    }

    if (!wantsPasswordChange) {
      return;
    }
    if (!data.currentPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ingresa tu contraseña actual para cambiarla',
        path: ['currentPassword'],
      });
    }
    if (!data.newPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ingresa la nueva contraseña',
        path: ['newPassword'],
      });
    }
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Las contraseñas no coinciden',
        path: ['confirmPassword'],
      });
    }
  });

export const STAFF_STATUS_FILTERS = ['ALL', 'ACTIVE', 'INACTIVE'] as const;
export type StaffStatusFilter = (typeof STAFF_STATUS_FILTERS)[number];

export const staffQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  role: userRoleSchema.optional(),
  status: z.enum(STAFF_STATUS_FILTERS).default('ALL'),
});

export const staffMemberSchema = z.object({
  id: uuidSchema,
  email: z.string().email(),
  fullName: z.string(),
  phone: z.string().nullable(),
  avatarPath: z.string().nullable(),
  role: userRoleSchema,
  isActive: z.boolean(),
  mustChangePassword: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type ToggleStaffStatusInput = z.infer<typeof toggleStaffStatusSchema>;
export type ResetStaffPasswordInput = z.infer<typeof resetStaffPasswordSchema>;
export type UpdateOwnPersonalInfoInput = z.infer<
  typeof updateOwnPersonalInfoSchema
>;
export type ChangeOwnPasswordInput = z.infer<typeof changeOwnPasswordSchema>;
export type UpdateOwnProfileInput = z.infer<typeof updateOwnProfileSchema>;
export type StaffQueryInput = z.infer<typeof staffQuerySchema>;
export type StaffMemberDto = z.infer<typeof staffMemberSchema>;
