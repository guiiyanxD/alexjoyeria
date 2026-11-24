import { z } from 'zod';
import { passwordSchema, uuidSchema } from '../common/common.schema.js';

export const USER_ROLES = ['ADMIN', 'SELLER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const userRoleSchema = z.enum(USER_ROLES, {
  errorMap: () => ({ message: 'El rol debe ser ADMIN o SELLER' }),
});

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido'),
    password: z.string().min(1, 'Ingresa tu contraseña'),
  })
  .strict();

export const changeInitialPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirma tu nueva contraseña'),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export const authUserSchema = z.object({
  id: uuidSchema,
  email: z.string().email(),
  fullName: z.string(),
  phone: z.string().nullable(),
  avatarPath: z.string().nullable(),
  role: userRoleSchema,
  isActive: z.boolean(),
  mustChangePassword: z.boolean(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangeInitialPasswordInput = z.infer<typeof changeInitialPasswordSchema>;
export type AuthUserDto = z.infer<typeof authUserSchema>;
