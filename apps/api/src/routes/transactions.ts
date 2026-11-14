import { Router } from 'express';
import { asyncHandler, ok, pageMeta, pagination } from '../lib/http';
import { ApiError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { serializeTransaction } from '../lib/serialize';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { referenceParamSchema } from '../schemas/common';
import { listTransactionsSchema } from '../schemas/user';

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

transactionsRouter.get(
  '/',
  validate(listTransactionsSchema, 'query'),
  asyncHandler(async (req, res) => {
    const { status } = req.query as unknown as { status?: string };
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = { userId: req.authUser!.id, ...(status ? { status: status as never } : {}) };
    const [total, transactions] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { message: { select: { id: true, reference: true, subject: true, status: true, isSimulated: true } } },
      }),
    ]);
    ok(
      res,
      transactions.map((transaction) => ({
        ...serializeTransaction(transaction),
        message: transaction.message,
      })),
      pageMeta(total, page, limit),
    );
  }),
);

transactionsRouter.get(
  '/:reference',
  validate(referenceParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const transaction = await prisma.transaction.findFirst({
      where: { reference: req.params.reference, userId: req.authUser!.id },
      include: {
        message: { select: { id: true, reference: true, subject: true, status: true, deliveryStatus: true, isSimulated: true } },
        refunds: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!transaction) throw ApiError.notFound('That transaction could not be found.');
    ok(res, {
      ...serializeTransaction(transaction),
      message: transaction.message,
      refunds: transaction.refunds.map((refund) => ({
        id: refund.id,
        amountPesewas: refund.amountPesewas,
        status: refund.status,
        reason: refund.reason,
        createdAt: refund.createdAt,
      })),
    });
  }),
);
