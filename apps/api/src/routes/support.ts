import { Router } from 'express';
import { asyncHandler, created, ok } from '../lib/http';
import { ApiError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { serializeTicket } from '../lib/serialize';
import { makeReference } from '../lib/tokens';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParamSchema } from '../schemas/common';
import { createTicketSchema, ticketReplySchema } from '../schemas/user';

export const supportRouter = Router();

const FAQ = [
  {
    id: 'fees',
    question: 'How are the gift and fees calculated?',
    answer:
      'You choose the gift amount. UbuntuPay adds a 10% commission and a 1.95% processing fee, both shown before you pay. Your recipient receives the full gift amount.',
  },
  {
    id: 'delivery',
    question: 'How is my message delivered?',
    answer:
      'After payment is verified server-side, we prepare a private message page and send your recipient an SMS link. The status becomes Delivered only when a delivery receipt is received.',
  },
  {
    id: 'networks',
    question: 'Which mobile money networks are supported?',
    answer: 'MTN MoMo, Telecel Cash and AT Money are all supported through Paystack.',
  },
  {
    id: 'pending',
    question: 'What happens if my payment fails?',
    answer:
      'No message is sent and no fee is charged. You can retry the payment or edit your message before trying again.',
  },
  {
    id: 'delivered',
    question: 'Why does my message still say Sent?',
    answer:
      'Sent means the SMS provider accepted the notification. We only show Delivered after the provider or support confirms delivery. Some networks are slower than others.',
  },
  {
    id: 'refunds',
    question: 'Can I request a refund?',
    answer:
      'Contact support with your transaction reference. Refunds are reviewed by our finance team and, where approved, returned to the original mobile money account.',
  },
  {
    id: 'simulation',
    question: 'Why do I see “Simulated payment”?',
    answer:
      'When UbuntuPay runs without live Paystack keys it uses a clearly labelled simulator. No real money moves. Simulated payments and deliveries are never presented as real.',
  },
  {
    id: 'privacy',
    question: 'Who can see my recipient’s number?',
    answer:
      'Only you and authorised UbuntuPay staff can see recipient details. The public message page never displays phone numbers or email addresses.',
  },
];

supportRouter.get('/faq', (_req, res) => {
  ok(res, FAQ);
});

supportRouter.use(requireAuth);

const TICKET_INCLUDE = { messages: { orderBy: { createdAt: 'asc' as const } } };

supportRouter.get(
  '/tickets',
  asyncHandler(async (req, res) => {
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: req.authUser!.id },
      include: TICKET_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });
    ok(res, tickets.map(serializeTicket));
  }),
);

supportRouter.post(
  '/tickets',
  validate(createTicketSchema),
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    let reference = makeReference('UBP-TKT', 6);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const exists = await prisma.supportTicket.findUnique({ where: { reference }, select: { id: true } });
      if (!exists) break;
      reference = makeReference('UBP-TKT', 6);
    }
    const ticket = await prisma.supportTicket.create({
      data: {
        reference,
        userId: user.id,
        subject: req.body.subject,
        category: req.body.category,
        messages: {
          create: { authorId: user.id, authorRole: 'USER', body: req.body.message },
        },
      },
      include: TICKET_INCLUDE,
    });
    created(res, serializeTicket(ticket));
  }),
);

supportRouter.get(
  '/tickets/:id',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const ticket = await prisma.supportTicket.findFirst({
      where: { id: req.params.id, userId: req.authUser!.id },
      include: TICKET_INCLUDE,
    });
    if (!ticket) throw ApiError.notFound('That support ticket could not be found.');
    ok(res, serializeTicket(ticket));
  }),
);

supportRouter.post(
  '/tickets/:id/messages',
  validate(idParamSchema, 'params'),
  validate(ticketReplySchema),
  asyncHandler(async (req, res) => {
    const user = req.authUser!;
    const ticket = await prisma.supportTicket.findFirst({ where: { id: req.params.id, userId: user.id } });
    if (!ticket) throw ApiError.notFound('That support ticket could not be found.');
    const updated = await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        ...(ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? { status: 'OPEN', closedAt: null } : {}),
        messages: { create: { authorId: user.id, authorRole: 'USER', body: req.body.body } },
      },
      include: TICKET_INCLUDE,
    });
    created(res, serializeTicket(updated));
  }),
);
