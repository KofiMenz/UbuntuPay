import { Router } from 'express';
import { asyncHandler, clientIp, ok, pageMeta, pagination } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import { recordAudit } from '../../lib/audit';
import { prisma } from '../../lib/prisma';
import { markDeliveredByAdmin, retryDelivery } from '../../services/delivery';
import { requireAdmin, requireAdminWrite } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { idParamSchema } from '../../schemas/common';
import { adminDeliveriesQuerySchema, markDeliveredSchema } from '../../schemas/admin';
import { messageWhere } from './helpers';

export const adminDeliveriesRouter = Router();
adminDeliveriesRouter.use(requireAdmin);

adminDeliveriesRouter.get(
  '/',
  validate(adminDeliveriesQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as { status?: string; simulated?: boolean; search?: string };
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = messageWhere(query);
    const [total, messages] = await Promise.all([
      prisma.message.count({ where }),
      prisma.message.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          deliveryEvents: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
      }),
    ]);
    ok(
      res,
      messages.map((message) => ({
        id: message.id,
        reference: message.reference,
        subject: message.subject,
        recipient: message.recipientFullName,
        recipientPhone: message.recipientPhone,
        network: message.recipientNetwork,
        status: message.status,
        deliveryStatus: message.deliveryStatus,
        deliveryReference: message.deliveryReference,
        providerMessageId: message.providerMessageId,
        failureReason: message.failureReason,
        isSimulated: message.isSimulated,
        paidAt: message.paidAt,
        sentAt: message.sentAt,
        deliveredAt: message.deliveredAt,
        createdAt: message.createdAt,
        updatedAt: message.updatedAt,
        user: message.user,
        lastEvent: message.deliveryEvents[0] ?? null,
      })),
      pageMeta(total, page, limit),
    );
  }),
);

adminDeliveriesRouter.post(
  '/messages/:id/retry-delivery',
  requireAdminWrite,
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const message = await prisma.message.findUnique({ where: { id: req.params.id } });
    if (!message) throw ApiError.notFound('Message not found.');
    if (!message.paidAt) throw ApiError.conflict('This message has not been paid for.');
    const result = await retryDelivery(message.id);
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'delivery.retry',
      entityType: 'Message',
      entityId: message.id,
      metadata: { result: result.status, simulated: message.isSimulated },
      ipAddress: clientIp(req),
    });
    ok(res, { success: true, status: result.status });
  }),
);

adminDeliveriesRouter.post(
  '/messages/:id/mark-delivered',
  requireAdminWrite,
  validate(idParamSchema, 'params'),
  validate(markDeliveredSchema),
  asyncHandler(async (req, res) => {
    const message = await prisma.message.findUnique({ where: { id: req.params.id } });
    if (!message) throw ApiError.notFound('Message not found.');
    const updated = await markDeliveredByAdmin(message.id, req.body.proofNote);
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'delivery.mark_delivered',
      entityType: 'Message',
      entityId: message.id,
      metadata: { proofNote: req.body.proofNote, simulated: message.isSimulated },
      ipAddress: clientIp(req),
    });
    ok(res, {
      id: updated.id,
      status: updated.status,
      deliveryStatus: updated.deliveryStatus,
      deliveredAt: updated.deliveredAt,
      isSimulated: updated.isSimulated,
    });
  }),
);
