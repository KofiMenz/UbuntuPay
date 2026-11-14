import { Router } from 'express';
import { asyncHandler, ok } from '../lib/http';
import { ApiError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { serializeMessage, serializeTransaction } from '../lib/serialize';
import { requireAuth } from '../middleware/auth';
import { paymentLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { referenceParamSchema } from '../schemas/common';
import { initializePaymentSchema, simulatePaymentSchema } from '../schemas/user';
import { initializePayment, simulatePayment, verifyAndRefreshPayment } from '../services/payments';

export const paymentsRouter = Router();
paymentsRouter.use(requireAuth);

const PAYMENT_INCLUDE = {
  transactions: { orderBy: { createdAt: 'desc' as const } },
  deliveryEvents: { orderBy: { createdAt: 'asc' as const } },
  template: { select: { id: true, slug: true, title: true } },
};

paymentsRouter.post(
  '/initialize',
  paymentLimiter,
  validate(initializePaymentSchema),
  asyncHandler(async (req, res) => {
    const bundle = await initializePayment(req.authUser!, req.body);
    res.status(201).json({ data: bundle });
  }),
);

paymentsRouter.get(
  '/:reference',
  validate(referenceParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const found = await prisma.transaction.findFirst({
      where: { reference: req.params.reference, userId: req.authUser!.id },
      include: { message: true },
    });
    if (!found) throw ApiError.notFound('That payment could not be found.');
    const transaction = await verifyAndRefreshPayment(found);
    const refreshed = await prisma.transaction.findUniqueOrThrow({
      where: { id: transaction.id },
      include: { message: { include: PAYMENT_INCLUDE } },
    });
    ok(res, {
      payment: {
        ...serializeTransaction(refreshed),
        simulated: refreshed.isSimulated,
        mode: refreshed.isSimulated ? 'simulation' : 'live',
      },
      message: serializeMessage(refreshed.message, { detail: true }),
    });
  }),
);

paymentsRouter.post(
  '/:reference/simulate',
  paymentLimiter,
  validate(referenceParamSchema, 'params'),
  validate(simulatePaymentSchema),
  asyncHandler(async (req, res) => {
    const result = await simulatePayment({
      userId: req.authUser!.id,
      reference: req.params.reference,
      outcome: req.body.outcome,
      reason: req.body.reason,
      deliveryStatus: req.body.deliveryStatus,
    });
    const message = await prisma.message.findUniqueOrThrow({ where: { id: result.message.id }, include: PAYMENT_INCLUDE });
    ok(res, {
      payment: {
        ...serializeTransaction(result.transaction),
        simulated: true,
        mode: 'simulation',
      },
      message: serializeMessage(message, { detail: true }),
    });
  }),
);
