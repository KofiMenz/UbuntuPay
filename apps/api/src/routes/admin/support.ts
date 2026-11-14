import { Router } from 'express';
import { asyncHandler, clientIp, ok, pageMeta, pagination } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import { recordAudit } from '../../lib/audit';
import { notifyUser } from '../../lib/notify';
import { prisma } from '../../lib/prisma';
import { serializeTicket } from '../../lib/serialize';
import { requireSupport } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { idParamSchema } from '../../schemas/common';
import {
  adminTicketMessageSchema,
  adminTicketsQuerySchema,
  adminUpdateTicketSchema,
} from '../../schemas/admin';

export const adminSupportRouter = Router();
adminSupportRouter.use(requireSupport);

adminSupportRouter.get(
  '/tickets',
  validate(adminTicketsQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { status, priority, search } = req.query as unknown as {
      status?: string;
      priority?: string;
      search?: string;
    };
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = {
      ...(status ? { status: status as never } : {}),
      ...(priority ? { priority: priority as never } : {}),
      ...(search
        ? {
            OR: [
              { subject: { contains: search, mode: 'insensitive' as const } },
              { reference: { contains: search, mode: 'insensitive' as const } },
              { user: { fullName: { contains: search, mode: 'insensitive' as const } } },
              { user: { email: { contains: search, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };
    const [total, tickets] = await Promise.all([
      prisma.supportTicket.count({ where }),
      prisma.supportTicket.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          assignedTo: { select: { id: true, fullName: true, email: true } },
          messages: { orderBy: { createdAt: 'desc' }, take: 2 },
          _count: { select: { messages: true } },
        },
      }),
    ]);
    ok(
      res,
      tickets.map((ticket) => ({
        ...serializeTicket(ticket),
        messageCount: ticket._count.messages,
      })),
      pageMeta(total, page, limit),
    );
  }),
);

adminSupportRouter.get(
  '/tickets/:id',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const ticket = await prisma.supportTicket.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        assignedTo: { select: { id: true, fullName: true, email: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!ticket) throw ApiError.notFound('Ticket not found.');
    ok(res, serializeTicket(ticket));
  }),
);

adminSupportRouter.patch(
  '/tickets/:id',
  validate(idParamSchema, 'params'),
  validate(adminUpdateTicketSchema),
  asyncHandler(async (req, res) => {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
    if (!ticket) throw ApiError.notFound('Ticket not found.');
    if (req.body.assignedToId) {
      const assignee = await prisma.user.findUnique({ where: { id: req.body.assignedToId } });
      if (!assignee || !['SUPPORT', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'].includes(assignee.role)) {
        throw ApiError.validation('Choose an active UbuntuPay staff member.', { field: 'assignedToId' });
      }
    }
    const statusChanged = req.body.status !== undefined && req.body.status !== ticket.status;
    const updated = await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        ...(req.body.status !== undefined ? { status: req.body.status } : {}),
        ...(req.body.priority !== undefined ? { priority: req.body.priority } : {}),
        ...(req.body.assignedToId !== undefined ? { assignedToId: req.body.assignedToId } : {}),
        ...(req.body.status === 'CLOSED' ? { closedAt: new Date() } : {}),
        ...(statusChanged && req.body.status !== 'CLOSED' ? { closedAt: null } : {}),
      },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        assignedTo: { select: { id: true, fullName: true, email: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'support.ticket.update',
      entityType: 'SupportTicket',
      entityId: ticket.id,
      metadata: { changes: req.body },
      ipAddress: clientIp(req),
    });
    if (statusChanged) {
      await notifyUser({
        userId: ticket.userId,
        type: 'support',
        title: `Ticket ${updated.status.toLowerCase()}`,
        body: `Your ticket “${ticket.subject}” is now ${updated.status.toLowerCase()}.`,
      });
    }
    ok(res, serializeTicket(updated));
  }),
);

adminSupportRouter.post(
  '/tickets/:id/messages',
  validate(idParamSchema, 'params'),
  validate(adminTicketMessageSchema),
  asyncHandler(async (req, res) => {
    const actor = req.authUser!;
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
    if (!ticket) throw ApiError.notFound('Ticket not found.');
    const updated = await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        ...(ticket.status === 'OPEN' ? { status: 'PENDING' } : {}),
        messages: { create: { authorId: actor.id, authorRole: 'SUPPORT', body: req.body.body } },
      },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        assignedTo: { select: { id: true, fullName: true, email: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    await recordAudit({
      actorId: actor.id,
      action: 'support.ticket.reply',
      entityType: 'SupportTicket',
      entityId: ticket.id,
      ipAddress: clientIp(req),
    });
    await notifyUser({
      userId: ticket.userId,
      type: 'support',
      title: 'Support replied',
      body: `There is a new reply on “${ticket.subject}”.`,
    });
    ok(res, serializeTicket(updated));
  }),
);
