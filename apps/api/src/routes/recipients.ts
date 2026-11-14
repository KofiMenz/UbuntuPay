import { Router } from 'express';
import { asyncHandler, created, ok } from '../lib/http';
import { ApiError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { serializeRecipient } from '../lib/serialize';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { idParamSchema } from '../schemas/common';
import { listRecipientsSchema, recipientBodySchema, updateRecipientSchema } from '../schemas/user';

export const recipientsRouter = Router();
recipientsRouter.use(requireAuth);

recipientsRouter.get(
  '/',
  validate(listRecipientsSchema, 'query'),
  asyncHandler(async (req, res) => {
    const { search } = req.query as unknown as { search?: string };
    const recipients = await prisma.recipient.findMany({
      where: {
        userId: req.authUser!.id,
        ...(search
          ? {
              OR: [
                { fullName: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { fullName: 'asc' },
    });
    ok(res, recipients.map(serializeRecipient));
  }),
);

recipientsRouter.post(
  '/',
  validate(recipientBodySchema),
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const body = req.body;
    const existing = await prisma.recipient.findUnique({
      where: { userId_phone: { userId: user.id, phone: body.phone } },
    });
    const recipient = existing
      ? await prisma.recipient.update({
          where: { id: existing.id },
          data: {
            fullName: body.fullName,
            network: body.network,
            email: body.email ?? null,
            ...(body.relationship !== undefined ? { relationship: body.relationship ?? null } : {}),
          },
        })
      : await prisma.recipient.create({
          data: {
            userId: user.id,
            fullName: body.fullName,
            phone: body.phone,
            network: body.network,
            email: body.email ?? null,
            relationship: body.relationship ?? null,
          },
        });
    if (existing) ok(res, serializeRecipient(recipient));
    else created(res, serializeRecipient(recipient));
  }),
);

recipientsRouter.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateRecipientSchema),
  asyncHandler(async (req, res) => {
    const recipient = await prisma.recipient.findFirst({ where: { id: req.params.id, userId: req.authUser!.id } });
    if (!recipient) throw ApiError.notFound('That recipient could not be found.');
    if (req.body.phone && req.body.phone !== recipient.phone) {
      const clash = await prisma.recipient.findUnique({
        where: { userId_phone: { userId: req.authUser!.id, phone: req.body.phone } },
      });
      if (clash) throw ApiError.conflict('You already have a recipient with that number.');
    }
    const updated = await prisma.recipient.update({
      where: { id: recipient.id },
      data: {
        ...(req.body.fullName !== undefined ? { fullName: req.body.fullName } : {}),
        ...(req.body.phone !== undefined ? { phone: req.body.phone } : {}),
        ...(req.body.network !== undefined ? { network: req.body.network } : {}),
        ...(req.body.email !== undefined ? { email: req.body.email ?? null } : {}),
        ...(req.body.relationship !== undefined ? { relationship: req.body.relationship ?? null } : {}),
      },
    });
    ok(res, serializeRecipient(updated));
  }),
);

recipientsRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const result = await prisma.recipient.deleteMany({ where: { id: req.params.id, userId: req.authUser!.id } });
    if (result.count === 0) throw ApiError.notFound('That recipient could not be found.');
    ok(res, { success: true });
  }),
);
