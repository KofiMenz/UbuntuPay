import { Router } from 'express';
import { asyncHandler, ok, pageMeta, pagination } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import { recordAudit } from '../../lib/audit';
import { clientIp } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import { serializeAdminUser } from '../../lib/serialize';
import { requireAdmin, requireAdminWrite, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { idParamSchema } from '../../schemas/common';
import { adminUpdateUserSchema, adminUsersQuerySchema } from '../../schemas/admin';

export const adminUsersRouter = Router();
adminUsersRouter.use(requireAdmin);

adminUsersRouter.get(
  '/',
  validate(adminUsersQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { search, status, role } = req.query as unknown as { search?: string; status?: 'ACTIVE' | 'SUSPENDED'; role?: string };
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = {
      ...(status ? { status } : {}),
      ...(role ? { role: role as never } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        include: { _count: { select: { messages: true, transactions: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);
    ok(res, users.map((user) => serializeAdminUser(user)), pageMeta(total, page, limit));
  }),
);

adminUsersRouter.get(
  '/:id',
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: { messages: true, transactions: true, recipients: true, tickets: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, reference: true, subject: true, status: true, createdAt: true } },
        transactions: { orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, reference: true, status: true, totalChargedPesewas: true, isSimulated: true, createdAt: true } },
      },
    });
    if (!user) throw ApiError.notFound('User not found.');
    ok(res, {
      ...serializeAdminUser(user),
      recipients: user._count.recipients,
      tickets: user._count.tickets,
      recentMessages: user.messages,
      recentTransactions: user.transactions,
    });
  }),
);

adminUsersRouter.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(adminUpdateUserSchema),
  requireAdminWrite,
  asyncHandler(async (req, res) => {
    const actor = req.authUser!;
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) throw ApiError.notFound('User not found.');
    if (target.id === actor.id) throw ApiError.conflict('You cannot change your own role or status.');

    if (req.body.role !== undefined && req.body.role !== target.role) {
      if (actor.role !== 'SUPER_ADMIN') throw ApiError.forbidden('Only a SUPER_ADMIN can change roles.');
      if (target.role === 'SUPER_ADMIN' && actor.id !== target.id) {
        const otherSuperAdmins = await prisma.user.count({
          where: { role: 'SUPER_ADMIN', status: 'ACTIVE', NOT: { id: target.id } },
        });
        if (otherSuperAdmins === 0) throw ApiError.conflict('At least one active SUPER_ADMIN must remain.');
      }
    }
    if (req.body.status === 'SUSPENDED' && target.role === 'SUPER_ADMIN') {
      if (actor.role !== 'SUPER_ADMIN') throw ApiError.forbidden('Only a SUPER_ADMIN can suspend another SUPER_ADMIN.');
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: {
        ...(req.body.status !== undefined ? { status: req.body.status } : {}),
        ...(req.body.role !== undefined ? { role: req.body.role } : {}),
      },
      include: { _count: { select: { messages: true, transactions: true } } },
    });
    if (req.body.status === 'SUSPENDED') {
      await prisma.refreshToken.updateMany({ where: { userId: target.id, revokedAt: null }, data: { revokedAt: new Date() } });
    }
    await recordAudit({
      actorId: actor.id,
      action: 'admin.user.update',
      entityType: 'User',
      entityId: target.id,
      metadata: { changes: req.body },
      ipAddress: clientIp(req),
    });
    ok(res, serializeAdminUser(updated));
  }),
);

export const superAdminRouter = Router();
superAdminRouter.use(requireRole('SUPER_ADMIN'));
