import { Router } from 'express';
import { asyncHandler, clientIp, ok, pageMeta, pagination } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import { recordAudit } from '../../lib/audit';
import { notifyUser } from '../../lib/notify';
import { createPaystackRefund } from '../../lib/paystack';
import { prisma } from '../../lib/prisma';
import { serializeRefund, serializeTransaction } from '../../lib/serialize';
import { makeReference } from '../../lib/tokens';
import { requireAdmin, requireFinance } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { idParamSchema } from '../../schemas/common';
import {
  adminPaymentsQuerySchema,
  adminTransactionsQuerySchema,
  createRefundSchema,
  refundActionSchema,
  reportQuerySchema,
} from '../../schemas/admin';
import { dateRange, toCsv, transactionWhere } from './helpers';

export const adminFinanceRouter = Router();
adminFinanceRouter.use(requireAdmin);

adminFinanceRouter.get(
  '/transactions',
  validate(adminTransactionsQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as Parameters<typeof transactionWhere>[0];
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = transactionWhere(query);
    const [total, transactions] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          message: { select: { id: true, reference: true, subject: true, status: true, isSimulated: true } },
        },
      }),
    ]);
    ok(
      res,
      transactions.map((transaction) => ({
        ...serializeTransaction(transaction),
        user: transaction.user,
        message: transaction.message,
      })),
      pageMeta(total, page, limit),
    );
  }),
);

adminFinanceRouter.get(
  '/payments',
  validate(adminPaymentsQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as Parameters<typeof transactionWhere>[0];
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = transactionWhere(query);
    const [total, transactions] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          message: { select: { id: true, reference: true, subject: true, status: true, paidAt: true } },
        },
      }),
    ]);
    ok(
      res,
      transactions.map((transaction) => ({
        ...serializeTransaction(transaction),
        user: transaction.user,
        message: transaction.message,
        providerReference: transaction.providerReference,
        authorizationUrl: transaction.authorizationUrl,
      })),
      pageMeta(total, page, limit),
    );
  }),
);

adminFinanceRouter.post(
  '/transactions/:id/refund',
  requireFinance,
  validate(idParamSchema, 'params'),
  validate(createRefundSchema),
  asyncHandler(async (req, res) => {
    const actor = req.authUser!;
    const transaction = await prisma.transaction.findUnique({
      where: { id: req.params.id },
      include: { message: true, refunds: true },
    });
    if (!transaction) throw ApiError.notFound('Transaction not found.');
    if (transaction.status !== 'SUCCESS') throw ApiError.conflict('Only successful transactions can be refunded.');
    const alreadyRefunded = transaction.refunds
      .filter((refund) => !['REJECTED', 'FAILED'].includes(refund.status))
      .reduce((sum, refund) => sum + refund.amountPesewas, 0);
    const available = transaction.totalChargedPesewas - alreadyRefunded;
    if (req.body.amountPesewas > available) {
      throw ApiError.validation(`Refund cannot exceed GHS ${(available / 100).toFixed(2)} for this transaction.`, {
        availablePesewas: available,
      });
    }

    const refund = await prisma.refund.create({
      data: {
        transactionId: transaction.id,
        amountPesewas: req.body.amountPesewas,
        reason: req.body.reason,
        requestedById: actor.id,
      },
      include: {
        transaction: { include: { message: { select: { id: true, reference: true } } } },
        requestedBy: { select: { id: true, fullName: true } },
      },
    });
    await recordAudit({
      actorId: actor.id,
      action: 'refund.request',
      entityType: 'Refund',
      entityId: refund.id,
      metadata: {
        transactionReference: transaction.reference,
        amountPesewas: refund.amountPesewas,
        simulated: transaction.isSimulated,
      },
      ipAddress: clientIp(req),
    });
    await notifyUser({
      userId: transaction.userId,
      type: 'payment',
      title: 'Refund requested',
      body: `A refund review has started for GHS ${(refund.amountPesewas / 100).toFixed(2)}${transaction.isSimulated ? ' (simulated transaction)' : ''}. We will update you when it is decided.`,
      messageId: transaction.messageId,
      transactionId: transaction.id,
    });
    res.status(201).json({ data: serializeRefund(refund) });
  }),
);

adminFinanceRouter.get(
  '/refunds',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const where = status ? { status: status as never } : {};
    const [total, refunds] = await Promise.all([
      prisma.refund.count({ where }),
      prisma.refund.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: {
          transaction: { include: { message: { select: { id: true, reference: true } }, user: { select: { id: true, fullName: true, email: true } } } },
          requestedBy: { select: { id: true, fullName: true } },
        },
      }),
    ]);
    ok(res, refunds.map(serializeRefund), pageMeta(total, page, limit));
  }),
);

adminFinanceRouter.patch(
  '/refunds/:id',
  requireFinance,
  validate(idParamSchema, 'params'),
  validate(refundActionSchema),
  asyncHandler(async (req, res) => {
    const actor = req.authUser!;
    const refund = await prisma.refund.findUnique({
      where: { id: req.params.id },
      include: { transaction: { include: { message: true } } },
    });
    if (!refund) throw ApiError.notFound('Refund not found.');
    const { action, note } = req.body;

    if (action === 'approve') {
      if (refund.status !== 'REQUESTED') throw ApiError.conflict('Only a requested refund can be approved.');
      const approved = await prisma.refund.update({
        where: { id: refund.id },
        data: { status: 'APPROVED', reviewedById: actor.id },
        include: { transaction: { include: { message: { select: { id: true, reference: true } } } }, requestedBy: { select: { id: true, fullName: true } } },
      });
      await recordAudit({ actorId: actor.id, action: 'refund.approve', entityType: 'Refund', entityId: refund.id, metadata: { note }, ipAddress: clientIp(req) });
      await notifyUser({
        userId: refund.transaction.userId,
        type: 'payment',
        title: 'Refund approved',
        body: `Your refund of GHS ${(refund.amountPesewas / 100).toFixed(2)} was approved. Processing comes next.`,
        messageId: refund.transaction.messageId,
        transactionId: refund.transactionId,
      });
      ok(res, serializeRefund(approved));
      return;
    }

    if (action === 'reject') {
      if (!['REQUESTED', 'APPROVED'].includes(refund.status)) throw ApiError.conflict('This refund can no longer be rejected.');
      const rejected = await prisma.refund.update({
        where: { id: refund.id },
        data: { status: 'REJECTED', reviewedById: actor.id },
        include: { transaction: { include: { message: { select: { id: true, reference: true } } } }, requestedBy: { select: { id: true, fullName: true } } },
      });
      await recordAudit({ actorId: actor.id, action: 'refund.reject', entityType: 'Refund', entityId: refund.id, metadata: { note }, ipAddress: clientIp(req) });
      await notifyUser({
        userId: refund.transaction.userId,
        type: 'payment',
        title: 'Refund not approved',
        body: `Your refund request was not approved.${note ? ` Note: ${note}` : ''} Contact support if you need more detail.`,
        messageId: refund.transaction.messageId,
        transactionId: refund.transactionId,
      });
      ok(res, serializeRefund(rejected));
      return;
    }

    if (refund.status === 'COMPLETED') {
      ok(res, serializeRefund(refund));
      return;
    }
    if (['REJECTED', 'FAILED'].includes(refund.status)) throw ApiError.conflict('This refund cannot be completed.');

    await prisma.refund.update({ where: { id: refund.id }, data: { status: 'PROCESSING', reviewedById: actor.id } });
    let providerReference = refund.providerReference;
    if (refund.transaction.isSimulated) {
      providerReference = makeReference('SIM-REFUND', 8);
    } else {
      try {
        const providerRefund = await createPaystackRefund({
          reference: refund.transaction.reference,
          amountPesewas: refund.amountPesewas,
          reason: refund.reason,
        });
        providerReference = String(providerRefund.id ?? providerRefund.reference ?? '');
      } catch (error) {
        await prisma.refund.update({ where: { id: refund.id }, data: { status: 'FAILED' } });
        throw error;
      }
    }

    const completedRefunds = await prisma.refund.findMany({
      where: { transactionId: refund.transactionId, status: 'COMPLETED' },
      select: { amountPesewas: true },
    });
    const completedTotal = completedRefunds.reduce((sum, item) => sum + item.amountPesewas, 0) + refund.amountPesewas;
    const fullyRefunded = completedTotal >= refund.transaction.totalChargedPesewas;

    const [updated] = await prisma.$transaction([
      prisma.refund.update({
        where: { id: refund.id },
        data: {
          status: 'COMPLETED',
          providerReference,
          reviewedById: actor.id,
          completedAt: new Date(),
        },
        include: {
          transaction: { include: { message: { select: { id: true, reference: true } } } },
          requestedBy: { select: { id: true, fullName: true } },
        },
      }),
      prisma.transaction.update({
        where: { id: refund.transactionId },
        data: { status: fullyRefunded ? 'REFUNDED' : 'PARTIALLY_REFUNDED' },
      }),
      prisma.message.update({
        where: { id: refund.transaction.messageId },
        data: fullyRefunded
          ? { status: 'REFUNDED', deliveryStatus: 'FAILED', refundedAt: new Date() }
          : { refundedAt: new Date() },
      }),
    ]);

    await recordAudit({
      actorId: actor.id,
      action: 'refund.complete',
      entityType: 'Refund',
      entityId: refund.id,
      metadata: { amountPesewas: refund.amountPesewas, simulated: refund.transaction.isSimulated, note },
      ipAddress: clientIp(req),
    });
    await notifyUser({
      userId: refund.transaction.userId,
      type: 'payment',
      title: refund.transaction.isSimulated ? 'Simulated refund completed' : 'Refund completed',
      body: refund.transaction.isSimulated
        ? `SIMULATED refund of GHS ${(refund.amountPesewas / 100).toFixed(2)} completed. No real money moved.`
        : `Your refund of GHS ${(refund.amountPesewas / 100).toFixed(2)} has been sent back to your mobile money account.`,
      messageId: refund.transaction.messageId,
      transactionId: refund.transactionId,
    });
    ok(res, serializeRefund(updated));
  }),
);

adminFinanceRouter.get(
  '/reports/financial',
  requireFinance,
  validate(reportQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { from, to, format, includeSimulated } = req.query as unknown as {
      from?: string;
      to?: string;
      format: 'json' | 'csv';
      includeSimulated?: boolean;
    };
    const range = dateRange(from, to, 30);
    const transactions = await prisma.transaction.findMany({
      where: {
        status: 'SUCCESS',
        createdAt: { gte: range.from, lte: range.to },
        ...(includeSimulated ? {} : { isSimulated: false }),
      },
      orderBy: { createdAt: 'asc' },
      take: 10000,
      include: {
        user: { select: { fullName: true, email: true } },
        message: { select: { reference: true, status: true } },
      },
    });
    const summary = transactions.reduce(
      (acc, transaction) => {
        acc.transactionCount += 1;
        acc.giftPesewas += transaction.giftAmountPesewas;
        acc.commissionPesewas += transaction.commissionPesewas;
        acc.processingFeesPesewas += transaction.processingFeePesewas;
        acc.grossPesewas += transaction.totalChargedPesewas;
        acc.netPesewas += transaction.netAmountPesewas;
        if (transaction.isSimulated) acc.simulatedGrossPesewas += transaction.totalChargedPesewas;
        return acc;
      },
      {
        transactionCount: 0,
        giftPesewas: 0,
        commissionPesewas: 0,
        processingFeesPesewas: 0,
        grossPesewas: 0,
        netPesewas: 0,
        simulatedGrossPesewas: 0,
      },
    );

    const rows = transactions.map((transaction) => ({
      reference: transaction.reference,
      messageReference: transaction.message?.reference ?? '',
      customer: transaction.user.fullName,
      email: transaction.user.email,
      phone: transaction.phone ?? '',
      network: transaction.network ?? '',
      status: transaction.status,
      giftPesewas: transaction.giftAmountPesewas,
      commissionPesewas: transaction.commissionPesewas,
      processingFeePesewas: transaction.processingFeePesewas,
      grossPesewas: transaction.totalChargedPesewas,
      netPesewas: transaction.netAmountPesewas,
      simulated: transaction.isSimulated,
      paidAt: transaction.paidAt?.toISOString() ?? transaction.createdAt.toISOString(),
    }));

    if (format === 'csv') {
      const csv = toCsv(rows, [
        'reference',
        'messageReference',
        'customer',
        'email',
        'phone',
        'network',
        'status',
        'giftPesewas',
        'commissionPesewas',
        'processingFeePesewas',
        'grossPesewas',
        'netPesewas',
        'simulated',
        'paidAt',
      ]);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="ubuntupay-financial-${range.from.toISOString().slice(0, 10)}-to-${range.to.toISOString().slice(0, 10)}.csv"`);
      res.send(`\uFEFF${csv}`);
      return;
    }

    await recordAudit({
      actorId: req.authUser!.id,
      action: 'report.financial.read',
      entityType: 'Report',
      metadata: { from: range.from, to: range.to, includeSimulated: Boolean(includeSimulated) },
      ipAddress: clientIp(req),
    });

    ok(res, {
      from: range.from,
      to: range.to,
      includeSimulated: Boolean(includeSimulated),
      currency: 'GHS',
      summary,
      rows,
    });
  }),
);
