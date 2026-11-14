import { Router } from 'express';
import { asyncHandler, ok } from '../lib/http';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { deviceTokenSchema } from '../schemas/user';

export const deviceTokensRouter = Router();
deviceTokensRouter.use(requireAuth);

deviceTokensRouter.post(
  '/',
  validate(deviceTokenSchema),
  asyncHandler(async (req, res) => {
    const token = await prisma.deviceToken.upsert({
      where: { token: req.body.token },
      update: { userId: req.authUser!.id, platform: req.body.platform, lastSeenAt: new Date() },
      create: { userId: req.authUser!.id, token: req.body.token, platform: req.body.platform },
    });
    ok(res, { id: token.id, platform: token.platform, registered: true });
  }),
);
