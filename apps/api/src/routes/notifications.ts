import { Router } from 'express';
import { asyncHandler, ok } from '../lib/http';
import { ApiError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { serializeNotification } from '../lib/serialize';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { z } from 'zod';
import { booleanQuery } from '../schemas/common';
import { idParamSchema } from '../schemas/common';

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get(
  '/',
  validate(z.object({ unreadOnly: booleanQuery }), 'query'),
  asyncHandler(async (req, res) => {
    const unreadOnly = Boolean((req.query as unknown as { unreadOnly?: boolean }).unreadOnly);
    const notifications = await prisma.notification.findMany({
      where: { userId: req.authUser!.id, ...(unreadOnly ? { readAt: null } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const unreadCount = await prisma.notification.count({ where: { userId: req.authUser!.id, readAt: null } });
    ok(res, notifications.map(serializeNotification), { unreadCount });
  }),
);

notificationsRouter.post(
  '/:id/read',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const notification = await prisma.notification.findFirst({
      where: { id: req.params.id, userId: req.authUser!.id },
    });
    if (!notification) throw ApiError.notFound('That notification could not be found.');
    const updated = await prisma.notification.update({
      where: { id: notification.id },
      data: { readAt: notification.readAt ?? new Date() },
    });
    ok(res, serializeNotification(updated));
  }),
);

notificationsRouter.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const result = await prisma.notification.updateMany({
      where: { userId: req.authUser!.id, readAt: null },
      data: { readAt: new Date() },
    });
    ok(res, { success: true, updated: result.count });
  }),
);
