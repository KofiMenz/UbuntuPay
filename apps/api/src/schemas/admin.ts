import { z } from 'zod';
import {
  NETWORKS,
  ROLES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  USER_STATUSES,
  booleanQuery,
  optionalEmail,
  optionalTrimmed,
  paginationSchema,
  phoneSchema,
} from './common';

export const statsQuerySchema = z.object({
  range: z.enum(['7d', '30d', '90d']).default('30d'),
});

export const adminUsersQuerySchema = paginationSchema.extend({
  search: optionalTrimmed(120),
  status: z.enum(USER_STATUSES).optional(),
  role: z.enum(ROLES).optional(),
});

export const adminUpdateUserSchema = z
  .object({
    status: z.enum(USER_STATUSES).optional(),
    role: z.enum(ROLES).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update.' });

export const adminTransactionsQuerySchema = paginationSchema.extend({
  status: z.enum(['INITIALIZED', 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED']).optional(),
  simulated: booleanQuery,
  search: optionalTrimmed(120),
  from: optionalTrimmed(40),
  to: optionalTrimmed(40),
});

export const adminDeliveriesQuerySchema = paginationSchema.extend({
  status: z.enum(['PENDING', 'PAYMENT_CONFIRMED', 'PROCESSING', 'SENT', 'DELIVERED', 'FAILED']).optional(),
  simulated: booleanQuery,
  search: optionalTrimmed(120),
});

export const createRefundSchema = z.object({
  amountPesewas: z.coerce.number().int().positive(),
  reason: z.string().trim().min(3).max(300),
});

export const refundActionSchema = z.object({
  action: z.enum(['approve', 'reject', 'complete']),
  note: z.string().trim().max(300).optional(),
});

export const markDeliveredSchema = z.object({
  proofNote: z.string().trim().min(5, 'Record how delivery was confirmed.').max(500),
});

const hexColour = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use a six-digit hex colour.');

const templateCoverImage = z
  .string()
  .trim()
  .max(800)
  .nullable()
  .optional()
  .transform((value) => (value === '' ? null : value));

export const collectionCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.'),
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2).max(1000),
  colorHex: hexColour,
  accentHex: hexColour,
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

export const collectionUpdateSchema = collectionCreateSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'Provide at least one field to update.',
});

export const templateCreateSchema = z.object({
  collectionSlug: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.'),
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(60),
  body: z.string().trim().min(10).max(4000),
  coverImageUrl: templateCoverImage,
  isPremium: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const templateUpdateSchema = templateCreateSchema
  .omit({ collectionSlug: true, slug: true })
  .partial()
  .extend({
    collectionSlug: z.string().trim().min(2).max(60).optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update.' });

export const adminTicketsQuerySchema = paginationSchema.extend({
  status: z.enum(TICKET_STATUSES).optional(),
  priority: z.enum(TICKET_PRIORITIES).optional(),
  search: optionalTrimmed(120),
});

export const adminUpdateTicketSchema = z
  .object({
    status: z.enum(TICKET_STATUSES).optional(),
    priority: z.enum(TICKET_PRIORITIES).optional(),
    assignedToId: z.string().trim().min(1).max(64).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update.' });

export const adminTicketMessageSchema = z.object({
  body: z.string().trim().min(1).max(3000),
});

export const reportQuerySchema = z.object({
  from: optionalTrimmed(40),
  to: optionalTrimmed(40),
  format: z.enum(['json', 'csv']).default('json'),
  includeSimulated: booleanQuery,
});

export const auditQuerySchema = paginationSchema.extend({
  action: optionalTrimmed(80),
  entityType: optionalTrimmed(80),
  actorId: optionalTrimmed(64),
});

export const createAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(200).transform((value) => value.toLowerCase()),
  phone: phoneSchema,
  password: z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/\d/),
  role: z.enum(['SUPPORT', 'FINANCE', 'ADMIN', 'SUPER_ADMIN']),
});

export const updateAdminSchema = z
  .object({
    status: z.enum(USER_STATUSES).optional(),
    role: z.enum(ROLES).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update.' });

export const settingsUpdateSchema = z
  .object({
    commissionRate: z.coerce.number().min(0).max(0.5).optional(),
    processingRate: z.coerce.number().min(0).max(0.2).optional(),
    minGiftPesewas: z.coerce.number().int().min(100).optional(),
    maxGiftPesewas: z.coerce.number().int().min(100).optional(),
    supportEmail: z.string().trim().email().optional(),
    supportPhone: z.string().trim().max(40).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one setting to update.' });

export const adminPaymentsQuerySchema = adminTransactionsQuerySchema.extend({
  network: z.enum(NETWORKS).optional(),
  email: optionalEmail,
});
