import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { asyncHandler, clientIp, created, ok, pageMeta, pagination } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import { recordAudit } from '../../lib/audit';
import { prisma } from '../../lib/prisma';
import { serializeAdminUser } from '../../lib/serialize';
import { getSettings, serializeSettings } from '../../lib/settings';
import { requireAdmin, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { idParamSchema } from '../../schemas/common';
import {
  auditQuerySchema,
  createAdminSchema,
  settingsUpdateSchema,
  updateAdminSchema,
} from '../../schemas/admin';

export const adminAuditRouter = Router();
adminAuditRouter.use(requireRole('ADMIN', 'SUPER_ADMIN'));

adminAuditRouter.get(
  '/',
  validate(auditQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { action, entityType, actorId } = req.query as unknown as {
      action?: string;
      entityType?: string;
      actorId?: string;
    };
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = {
      ...(action ? { action: { contains: action, mode: 'insensitive' as const } } : {}),
      ...(entityType ? { entityType } : {}),
      ...(actorId ? { actorId } : {}),
    };
    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { actor: { select: { id: true, fullName: true, email: true, role: true } } },
      }),
    ]);
    ok(
      res,
      logs.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata,
        ipAddress: log.ipAddress,
        actor: log.actor,
        createdAt: log.createdAt,
      })),
      pageMeta(total, page, limit),
    );
  }),
);

export const adminAdminsRouter = Router();
adminAdminsRouter.use(requireRole('SUPER_ADMIN'));

adminAdminsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, take } = pagination(req.query as unknown as { page?: number; limit?: number });
    const where = { role: { not: 'USER' as const } };
    const [total, admins] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
    ]);
    ok(res, admins.map((admin) => serializeAdminUser(admin)), pageMeta(total, page, limit));
  }),
);

adminAdminsRouter.post(
  '/',
  validate(createAdminSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: req.body.email }, { phone: req.body.phone }] },
      select: { id: true, email: true },
    });
    if (existing) {
      throw ApiError.conflict(existing.email === req.body.email ? 'That email is already registered.' : 'That phone number is already registered.');
    }
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const admin = await prisma.user.create({
      data: {
        fullName: req.body.fullName,
        email: req.body.email,
        phone: req.body.phone,
        passwordHash,
        role: req.body.role,
        verified: true,
      },
    });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'admin.create',
      entityType: 'User',
      entityId: admin.id,
      metadata: { role: admin.role, email: admin.email },
      ipAddress: clientIp(req),
    });
    created(res, serializeAdminUser(admin));
  }),
);

adminAdminsRouter.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateAdminSchema),
  asyncHandler(async (req, res) => {
    const actor = req.authUser!;
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) throw ApiError.notFound('Admin not found.');
    if (target.id === actor.id) throw ApiError.conflict('You cannot change your own role or status.');
    if (target.role === 'SUPER_ADMIN') {
      const others = await prisma.user.count({ where: { role: 'SUPER_ADMIN', status: 'ACTIVE', NOT: { id: target.id } } });
      if (others === 0) throw ApiError.conflict('At least one active SUPER_ADMIN must remain.');
    }
    if (req.body.role === 'USER') throw ApiError.validation('Use the user management screen to remove admin access.');
    const updated = await prisma.user.update({
      where: { id: target.id },
      data: {
        ...(req.body.role !== undefined ? { role: req.body.role } : {}),
        ...(req.body.status !== undefined ? { status: req.body.status } : {}),
      },
    });
    if (req.body.status === 'SUSPENDED') {
      await prisma.refreshToken.updateMany({ where: { userId: target.id, revokedAt: null }, data: { revokedAt: new Date() } });
    }
    await recordAudit({
      actorId: actor.id,
      action: 'admin.update',
      entityType: 'User',
      entityId: target.id,
      metadata: { changes: req.body },
      ipAddress: clientIp(req),
    });
    ok(res, serializeAdminUser(updated));
  }),
);

export const adminSettingsRouter = Router();
adminSettingsRouter.use(requireAdmin);

adminSettingsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    ok(res, serializeSettings(await getSettings()));
  }),
);

adminSettingsRouter.patch(
  '/',
  requireRole('SUPER_ADMIN'),
  validate(settingsUpdateSchema),
  asyncHandler(async (req, res) => {
    const current = await getSettings();
    const minGiftPesewas = req.body.minGiftPesewas ?? current.minGiftPesewas;
    const maxGiftPesewas = req.body.maxGiftPesewas ?? current.maxGiftPesewas;
    if (minGiftPesewas > maxGiftPesewas) throw ApiError.validation('The minimum gift cannot exceed the maximum gift.');
    const updated = await prisma.platformSetting.update({
      where: { id: 'singleton' },
      data: {
        ...(req.body.commissionRate !== undefined ? { commissionBps: Math.round(req.body.commissionRate * 10000) } : {}),
        ...(req.body.processingRate !== undefined ? { processingBps: Math.round(req.body.processingRate * 10000) } : {}),
        ...(req.body.minGiftPesewas !== undefined ? { minGiftPesewas } : {}),
        ...(req.body.maxGiftPesewas !== undefined ? { maxGiftPesewas } : {}),
        ...(req.body.supportEmail !== undefined ? { supportEmail: req.body.supportEmail } : {}),
        ...(req.body.supportPhone !== undefined ? { supportPhone: req.body.supportPhone } : {}),
      },
    });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'settings.update',
      entityType: 'PlatformSetting',
      entityId: updated.id,
      metadata: { changes: req.body },
      ipAddress: clientIp(req),
    });
    ok(res, serializeSettings(updated));
  }),
);
