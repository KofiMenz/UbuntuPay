import { z } from 'zod';
import { passwordSchema, phoneSchema } from './common';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(200).transform((value) => value.toLowerCase()),
  phone: phoneSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter the email you registered with.').max(200).transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Enter your password.').max(72),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20, 'A refresh token is required.').max(500),
});

export const updateMeSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80).optional(),
    email: z.string().trim().email().max(200).transform((value) => value.toLowerCase()).optional(),
    phone: phoneSchema.optional(),
    avatarUrl: z.string().trim().url('Enter a valid image URL.').max(500).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update.' });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: passwordSchema,
});
