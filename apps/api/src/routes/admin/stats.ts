import { Router } from 'express';
import { asyncHandler, ok } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import { validate } from '../../middleware/validate';
import { requireAdmin } from '../../middleware/auth';
import { statsQuerySchema } from '../../schemas/admin';
import { buildDaySeries, dayKey } from './helpers';

export const adminStatsRouter = Router();
adminStatsRouter.use(requireAdmin);

adminStatsRouter.get(
  '/',
  validate(statsQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { range } = req.query as unknown as { range: '7d' | '30d' | '90d' };
    const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
    const since = new Date(Date.now() - days * 86400000);

    const [usersTotal, usersNew, messagesTotal, messagesNew, paidMessages, deliveredMessages, transactions, refunds] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { createdAt: { gte: since } } }),
        prisma.message.count(),
        prisma.message.count({ where: { createdAt: { gte: since } } }),
        prisma.message.count({ where: { paidAt: { not: null } } }),
        prisma.message.count({ where: { status: 'DELIVERED' } }),
        prisma.transaction.findMany({
          where: { status: 'SUCCESS', createdAt: { gte: since } },
          select: {
            totalChargedPesewas: true,
            giftAmountPesewas: true,
            commissionPesewas: true,
            processingFeePesewas: true,
            netAmountPesewas: true,
            isSimulated: true,
            createdAt: true,
          },
        }),
        prisma.refund.findMany({
          where: { status: 'COMPLETED', createdAt: { gte: since } },
          select: { amountPesewas: true },
        }),
      ]);

    const summarize = (items: typeof transactions) =>
      items.reduce(
        (acc, item) => {
          acc.gmvPesewas += item.totalChargedPesewas;
          acc.giftPesewas += item.giftAmountPesewas;
          acc.commissionPesewas += item.commissionPesewas;
          acc.processingFeesPesewas += item.processingFeePesewas;
          acc.netPesewas += item.netAmountPesewas;
          acc.count += 1;
          return acc;
        },
        { gmvPesewas: 0, giftPesewas: 0, commissionPesewas: 0, processingFeesPesewas: 0, netPesewas: 0, count: 0 },
      );

    const real = summarize(transactions.filter((item) => !item.isSimulated));
    const simulated = summarize(transactions.filter((item) => item.isSimulated));
    const refundedPesewas = refunds.reduce((sum, refund) => sum + refund.amountPesewas, 0);

    const keys = buildDaySeries(days);
    const seriesMap = new Map(
      keys.map((date) => [date, { date, gmvPesewas: 0, commissionPesewas: 0, transactions: 0, simulatedGmvPesewas: 0 }]),
    );
    for (const transaction of transactions) {
      const entry = seriesMap.get(dayKey(transaction.createdAt));
      if (!entry) continue;
      if (transaction.isSimulated) {
        entry.simulatedGmvPesewas += transaction.totalChargedPesewas;
      } else {
        entry.gmvPesewas += transaction.totalChargedPesewas;
        entry.commissionPesewas += transaction.commissionPesewas;
        entry.transactions += 1;
      }
    }

    ok(res, {
      range,
      from: since,
      to: new Date(),
      users: { total: usersTotal, new: usersNew },
      messages: { total: messagesTotal, new: messagesNew, paid: paidMessages, delivered: deliveredMessages },
      deliveryRate: paidMessages > 0 ? Number(((deliveredMessages / paidMessages) * 100).toFixed(1)) : 0,
      real: {
        ...real,
        refundedPesewas,
        currency: 'GHS',
      },
      simulated: {
        ...simulated,
        label: 'SIMULATED — excluded from real revenue',
        currency: 'GHS',
      },
      series: Array.from(seriesMap.values()),
    });
  }),
);
