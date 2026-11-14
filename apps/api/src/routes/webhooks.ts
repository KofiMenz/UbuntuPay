import crypto from 'node:crypto';
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { config } from '../config';
import { ApiError } from '../lib/errors';
import { isValidPaystackSignature } from '../lib/paystack';
import { prisma } from '../lib/prisma';
import { safeCompare } from '../lib/tokens';
import { handlePaystackChargeFailed, handlePaystackChargeSuccess } from '../services/payments';
import { recordSmsReceipt } from '../services/delivery';

export const webhooksRouter = Router();

type PaystackEvent = {
  event?: string;
  data?: {
    id?: number | string;
    reference?: string;
    status?: string;
    gateway_response?: string;
  };
};

function eventKey(rawBody: Buffer | undefined, body: PaystackEvent): string {
  if (body.data?.id !== undefined) return String(body.data.id);
  if (body.data?.reference) return `${body.event ?? 'event'}:${body.data.reference}`;
  return crypto.createHash('sha256').update(rawBody ?? Buffer.from('')).digest('hex');
}

webhooksRouter.post('/paystack', async (req, res) => {
  if (!config.paystackSecretKey) {
    res.status(503).json({ error: { code: 'PAYSTACK_NOT_CONFIGURED', message: 'Paystack webhooks are not configured.' } });
    return;
  }
  const signature = req.header('x-paystack-signature');
  if (!isValidPaystackSignature(req.rawBody, signature)) {
    res.status(401).json({ error: { code: 'INVALID_SIGNATURE', message: 'Webhook signature verification failed.' } });
    return;
  }

  const body = req.body as PaystackEvent;
  const eventType = body.event ?? 'unknown';
  let webhook;
  try {
    webhook = await prisma.webhookEvent.create({
      data: {
        provider: 'paystack',
        eventId: eventKey(req.rawBody, body),
        eventType,
        payload: body as unknown as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }
    console.error('[webhook] could not record paystack event', error);
    res.status(500).json({ error: { code: 'WEBHOOK_ERROR', message: 'Webhook could not be recorded.' } });
    return;
  }

  res.status(200).json({ received: true });

  try {
    if (eventType === 'charge.success' && body.data?.reference) {
      await handlePaystackChargeSuccess(body.data.reference, body);
    } else if (eventType === 'charge.failed' && body.data?.reference) {
      await handlePaystackChargeFailed(body.data.reference, body.data.gateway_response);
    }
    await prisma.webhookEvent.update({ where: { id: webhook.id }, data: { processedAt: new Date() } });
  } catch (error) {
    console.error('[webhook] paystack processing failed', { eventId: webhook.id, eventType, error });
  }
});

const smsReceiptSchema = z.object({
  deliveryReference: z.string().min(4).max(64),
  status: z.string().min(2).max(40),
  providerMessageId: z.string().max(200).optional(),
  note: z.string().max(300).optional(),
});

webhooksRouter.post('/sms', async (req, res) => {
  if (!config.smsWebhookSecret) {
    res.status(503).json({ error: { code: 'SMS_WEBHOOK_NOT_CONFIGURED', message: 'SMS delivery receipts are not configured.' } });
    return;
  }
  const secret = req.header('x-sms-secret') ?? '';
  if (!safeCompare(secret, config.smsWebhookSecret)) {
    res.status(401).json({ error: { code: 'INVALID_SIGNATURE', message: 'Delivery receipt secret is invalid.' } });
    return;
  }
  const parsed = smsReceiptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid delivery receipt payload.' } });
    return;
  }
  try {
    const result = await recordSmsReceipt({
      deliveryReference: parsed.data.deliveryReference,
      status: parsed.data.status,
      providerMessageId: parsed.data.providerMessageId,
      note: parsed.data.note,
      simulated: config.smsProvider === 'simulation',
    });
    res.status(200).json({ received: true, ...result });
  } catch (error) {
    console.error('[webhook] SMS receipt failed', error);
    if (error instanceof ApiError) {
      res.status(error.status).json({ error: { code: error.code, message: error.message } });
      return;
    }
    res.status(500).json({ error: { code: 'WEBHOOK_ERROR', message: 'Receipt could not be processed.' } });
  }
});
