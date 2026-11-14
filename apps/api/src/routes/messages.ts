import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { config } from '../config';
import { asyncHandler, created, ok, pageMeta, pagination } from '../lib/http';
import { ApiError } from '../lib/errors';
import { isGiftAmountValid } from '../lib/money';
import { prisma } from '../lib/prisma';
import { serializeMessage } from '../lib/serialize';
import { getSettings, feeRates } from '../lib/settings';
import { makeReference } from '../lib/tokens';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParamSchema } from '../schemas/common';
import { createMessageSchema, listMessagesSchema, updateMessageSchema } from '../schemas/user';
import { retryDelivery } from '../services/delivery';

export const messagesRouter = Router();
messagesRouter.use(requireAuth);

const LIST_INCLUDE = {
  transactions: { orderBy: { createdAt: 'desc' as const }, take: 1 },
  template: { select: { id: true, slug: true, title: true } },
};

const DETAIL_INCLUDE = {
  transactions: { orderBy: { createdAt: 'desc' as const } },
  deliveryEvents: { orderBy: { createdAt: 'asc' as const } },
  template: { select: { id: true, slug: true, title: true } },
};

async function createMessageReference(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = makeReference('UBP-MSG');
    const existing = await prisma.message.findUnique({ where: { reference }, select: { id: true } });
    if (!existing) return reference;
  }
  throw new ApiError(500, 'REFERENCE_ERROR', 'Could not create a message reference.');
}

messagesRouter.post(
  '/',
  validate(createMessageSchema),
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const body = req.body;
    const settings = await getSettings();
    const fees = feeRates(settings);
    if (!isGiftAmountValid(body.giftAmountPesewas, fees)) {
      throw ApiError.validation(`Gifts run from GHS ${fees.minGiftPesewas / 100} to GHS ${fees.maxGiftPesewas / 100}.`);
    }

    let templateId: string | null = null;
    if (body.templateId) {
      const template = await prisma.template.findFirst({ where: { id: body.templateId, isActive: true }, select: { id: true } });
      if (!template) throw ApiError.validation('That template is not available.', { field: 'templateId' });
      templateId = template.id;
    }

    const recipient = body.recipient;
    await prisma.recipient.upsert({
      where: { userId_phone: { userId: user.id, phone: recipient.phone } },
      update: {
        fullName: recipient.fullName,
        network: recipient.network,
        ...(recipient.email !== undefined ? { email: recipient.email ?? null } : {}),
      },
      create: {
        userId: user.id,
        fullName: recipient.fullName,
        phone: recipient.phone,
        network: recipient.network,
        email: recipient.email ?? null,
      },
    });

    const message = await prisma.message.create({
      data: {
        reference: await createMessageReference(),
        userId: user.id,
        templateId,
        recipientFullName: recipient.fullName,
        recipientPhone: recipient.phone,
        recipientNetwork: recipient.network,
        recipientEmail: recipient.email ?? null,
        subject: body.subject,
        body: body.body,
        media: body.media ? (body.media as unknown as Prisma.InputJsonValue) : undefined,
        giftAmountPesewas: body.giftAmountPesewas,
        status: 'DRAFT',
        deliveryStatus: 'PENDING',
        isSimulated: config.paymentMode === 'simulation',
      },
      include: DETAIL_INCLUDE,
    });

    created(res, serializeMessage(message, { detail: true }));
  }),
);

messagesRouter.get(
  '/',
  validate(listMessagesSchema, 'query'),
  asyncHandler(async (req, res) => {
    const { status } = req.query as unknown as { status?: string };
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = { userId: req.authUser!.id, ...(status ? { status: status as never } : {}) };
    const [total, messages] = await Promise.all([
      prisma.message.count({ where }),
      prisma.message.findMany({
        where,
        include: LIST_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);
    ok(res, messages.map((message) => serializeMessage(message)), pageMeta(total, page, limit));
  }),
);

messagesRouter.get(
  '/:id',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const message = await prisma.message.findFirst({
      where: { id: req.params.id, userId: req.authUser!.id },
      include: DETAIL_INCLUDE,
    });
    if (!message) throw ApiError.notFound('That message could not be found.');
    ok(res, serializeMessage(message, { detail: true }));
  }),
);

messagesRouter.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateMessageSchema),
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const message = await prisma.message.findFirst({ where: { id: req.params.id, userId: user.id } });
    if (!message) throw ApiError.notFound('That message could not be found.');
    const editable = message.status === 'DRAFT' || (message.status === 'FAILED' && !message.paidAt);
    if (!editable) throw ApiError.conflict('Only unpaid drafts or failed payments can be edited.', { code: 'MESSAGE_LOCKED' });

    const settings = await getSettings();
    const fees = feeRates(settings);
    if (req.body.giftAmountPesewas !== undefined && !isGiftAmountValid(req.body.giftAmountPesewas, fees)) {
      throw ApiError.validation(`Gifts run from GHS ${fees.minGiftPesewas / 100} to GHS ${fees.maxGiftPesewas / 100}.`);
    }

    const recipientInput = req.body.recipient ?? {};
    const recipient = {
      fullName: recipientInput.fullName ?? message.recipientFullName,
      phone: recipientInput.phone ?? message.recipientPhone,
      network: recipientInput.network ?? message.recipientNetwork,
      email: recipientInput.email !== undefined ? recipientInput.email ?? null : message.recipientEmail,
    };

    if (recipientInput.phone || recipientInput.fullName || recipientInput.network) {
      const clash = await prisma.recipient.findFirst({
        where: { userId: user.id, phone: recipient.phone, NOT: { phone: message.recipientPhone } },
        select: { id: true },
      });
      if (clash) throw ApiError.conflict('You already have a recipient with that number.');
      await prisma.recipient.upsert({
        where: { userId_phone: { userId: user.id, phone: recipient.phone } },
        update: { fullName: recipient.fullName, network: recipient.network, email: recipient.email },
        create: { userId: user.id, ...recipient },
      });
    }

    const updated = await prisma.message.update({
      where: { id: message.id },
      data: {
        ...(req.body.subject !== undefined ? { subject: req.body.subject } : {}),
        ...(req.body.body !== undefined ? { body: req.body.body, renderedBody: null } : {}),
        ...(req.body.giftAmountPesewas !== undefined ? { giftAmountPesewas: req.body.giftAmountPesewas } : {}),
        ...(req.body.media !== undefined ? { media: req.body.media as unknown as Prisma.InputJsonValue } : {}),
        recipientFullName: recipient.fullName,
        recipientPhone: recipient.phone,
        recipientNetwork: recipient.network,
        recipientEmail: recipient.email,
        ...(message.status === 'FAILED' ? { status: 'DRAFT', deliveryStatus: 'PENDING', failureReason: null } : {}),
      },
      include: DETAIL_INCLUDE,
    });
    ok(res, serializeMessage(updated, { detail: true }));
  }),
);

messagesRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const message = await prisma.message.findFirst({ where: { id: req.params.id, userId: req.authUser!.id } });
    if (!message) throw ApiError.notFound('That message could not be found.');
    if (message.status !== 'DRAFT') throw ApiError.conflict('Only drafts can be deleted.');
    await prisma.message.delete({ where: { id: message.id } });
    ok(res, { success: true });
  }),
);

messagesRouter.post(
  '/:id/retry-delivery',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const message = await prisma.message.findFirst({ where: { id: req.params.id, userId: req.authUser!.id } });
    if (!message) throw ApiError.notFound('That message could not be found.');
    if (!message.paidAt) throw ApiError.conflict('This message has not been paid for yet.');
    if (message.status !== 'FAILED') throw ApiError.conflict('Only a failed paid message can be retried.');
    const result = await retryDelivery(message.id);
    const refreshed = await prisma.message.findUniqueOrThrow({ where: { id: message.id }, include: DETAIL_INCLUDE });
    ok(res, { ...serializeMessage(refreshed, { detail: true }), retryStatus: result.status });
  }),
);
