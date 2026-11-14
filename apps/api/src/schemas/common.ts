import { z } from 'zod';
import { normalizeGhanaPhone } from '../lib/phone';

export const NETWORKS = ['MTN', 'TELECEL', 'AT'] as const;
export const MESSAGE_STATUSES = [
  'DRAFT',
  'AWAITING_PAYMENT',
  'PAYMENT_CONFIRMED',
  'PROCESSING',
  'SENT',
  'DELIVERED',
  'FAILED',
  'REFUNDED',
] as const;
export const DELIVERY_STATUSES = ['PENDING', 'PAYMENT_CONFIRMED', 'PROCESSING', 'SENT', 'DELIVERED', 'FAILED'] as const;
export const TRANSACTION_STATUSES = ['INITIALIZED', 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'] as const;
export const ROLES = ['USER', 'SUPPORT', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'] as const;
export const USER_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export const TICKET_STATUSES = ['OPEN', 'PENDING', 'RESOLVED', 'CLOSED'] as const;
export const TICKET_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;

export const phoneSchema = z
  .string()
  .trim()
  .min(9, 'Enter a Ghana mobile number.')
  .transform((value, ctx) => {
    const normalized = normalizeGhanaPhone(value);
    if (!normalized) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter a valid Ghana mobile number.' });
      return z.NEVER;
    }
    return normalized;
  });

export const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .email('Enter a valid email address.')
  .transform((value) => value.toLowerCase())
  .optional();

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Passwords cannot be longer than 72 characters.')
  .regex(/[A-Za-z]/, 'Include at least one letter.')
  .regex(/\d/, 'Include at least one number.');

export const idParamSchema = z.object({ id: z.string().min(1).max(64) });
export const referenceParamSchema = z.object({ reference: z.string().min(4).max(64) });

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const booleanQuery = z
  .preprocess((value) => {
    if (value === undefined || value === '') return undefined;
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return value;
  }, z.boolean().optional());

export const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const moneySchema = z.coerce.number().int('Enter an amount in whole pesewas.').positive();
