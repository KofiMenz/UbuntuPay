import { z } from 'zod';
import { NETWORKS, optionalEmail, optionalTrimmed, paginationSchema, phoneSchema } from './common';

export const recipientBodySchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the recipient’s full name.').max(80),
  phone: phoneSchema,
  network: z.enum(NETWORKS),
  email: optionalEmail,
  relationship: optionalTrimmed(60),
});

export const updateRecipientSchema = recipientBodySchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'Provide at least one field to update.',
});

export const listRecipientsSchema = z.object({
  search: optionalTrimmed(100),
});

export const listMessagesSchema = paginationSchema.extend({
  status: z
    .enum(['DRAFT', 'AWAITING_PAYMENT', 'PAYMENT_CONFIRMED', 'PROCESSING', 'SENT', 'DELIVERED', 'FAILED', 'REFUNDED'])
    .optional(),
});

const mediaSchema = z.object({
  url: z.string().trim().min(1).max(800),
  type: z.enum(['image', 'video']),
  width: z.coerce.number().int().nonnegative().optional(),
  height: z.coerce.number().int().nonnegative().optional(),
  thumbnailUrl: z.string().trim().max(800).optional(),
  durationSeconds: z.coerce.number().nonnegative().optional(),
});

const recipientSnapshotSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  network: z.enum(NETWORKS),
  email: optionalEmail,
});

export const createMessageSchema = z.object({
  templateId: z.string().trim().max(64).optional(),
  subject: z.string().trim().min(1, 'Give your message a subject.').max(120),
  body: z.string().trim().min(1, 'Write a message.').max(2000),
  recipient: recipientSnapshotSchema,
  giftAmountPesewas: z.coerce.number().int().positive(),
  media: z.array(mediaSchema).max(8).optional(),
});

export const updateMessageSchema = z
  .object({
    subject: z.string().trim().min(1).max(120).optional(),
    body: z.string().trim().min(1).max(2000).optional(),
    giftAmountPesewas: z.coerce.number().int().positive().optional(),
    recipient: recipientSnapshotSchema.partial().optional(),
    media: z.array(mediaSchema).max(8).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field to update.' });

export const initializePaymentSchema = z.object({
  messageId: z.string().trim().min(1).max(64),
  amountPesewas: z.coerce.number().int('Amounts are whole pesewas.').positive(),
  network: z.enum(NETWORKS),
  phone: phoneSchema,
  email: optionalEmail,
});

export const simulatePaymentSchema = z.object({
  outcome: z.enum(['success', 'failure']).default('success'),
  reason: z.string().trim().max(300).optional(),
  deliveryStatus: z.enum(['SENT', 'DELIVERED']).optional(),
});

export const listTransactionsSchema = paginationSchema.extend({
  status: z.enum(['INITIALIZED', 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED']).optional(),
});

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Add a short subject.').max(140),
  category: z.string().trim().min(2).max(60),
  message: z.string().trim().min(10, 'Tell us a little more so we can help.').max(5000),
});

export const ticketReplySchema = z.object({
  body: z.string().trim().min(1).max(3000),
});

export const deviceTokenSchema = z.object({
  token: z.string().trim().min(10).max(500),
  platform: z.enum(['ios', 'android', 'web']),
});
