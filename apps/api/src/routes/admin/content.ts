import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, clientIp, created, ok, pageMeta, pagination } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import { recordAudit } from '../../lib/audit';
import { prisma } from '../../lib/prisma';
import { serializeCollection, serializeTemplate } from '../../lib/serialize';
import { requireAdmin, requireAdminWrite } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { idParamSchema } from '../../schemas/common';
import {
  collectionCreateSchema,
  collectionUpdateSchema,
  templateCreateSchema,
  templateUpdateSchema,
} from '../../schemas/admin';
import { booleanQuery, optionalTrimmed } from '../../schemas/common';

export const adminContentRouter = Router();
adminContentRouter.use(requireAdmin);

adminContentRouter.get(
  '/collections',
  asyncHandler(async (_req, res) => {
    const collections = await prisma.collection.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { templates: true } } },
    });
    ok(res, collections.map((collection) => serializeCollection(collection)));
  }),
);

adminContentRouter.post(
  '/collections',
  requireAdminWrite,
  validate(collectionCreateSchema),
  asyncHandler(async (req, res) => {
    const collection = await prisma.collection.create({
      data: {
        slug: req.body.slug,
        name: req.body.name,
        tagline: req.body.tagline,
        description: req.body.description,
        colorHex: req.body.colorHex,
        accentHex: req.body.accentHex,
        sortOrder: req.body.sortOrder ?? 0,
        isActive: req.body.isActive ?? true,
      },
      include: { _count: { select: { templates: true } } },
    });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'collection.create',
      entityType: 'Collection',
      entityId: collection.id,
      metadata: { slug: collection.slug },
      ipAddress: clientIp(req),
    });
    created(res, serializeCollection(collection));
  }),
);

adminContentRouter.patch(
  '/collections/:id',
  requireAdminWrite,
  validate(idParamSchema, 'params'),
  validate(collectionUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.collection.findUnique({ where: { id: req.params.id } });
    if (!existing) throw ApiError.notFound('Collection not found.');
    const collection = await prisma.collection.update({
      where: { id: existing.id },
      data: req.body,
      include: { _count: { select: { templates: true } } },
    });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'collection.update',
      entityType: 'Collection',
      entityId: collection.id,
      metadata: { changes: req.body },
      ipAddress: clientIp(req),
    });
    ok(res, serializeCollection(collection));
  }),
);

adminContentRouter.delete(
  '/collections/:id',
  requireAdminWrite,
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const collection = await prisma.collection.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { templates: true } } },
    });
    if (!collection) throw ApiError.notFound('Collection not found.');
    if (collection._count.templates > 0) {
      throw ApiError.conflict('Move or delete this collection’s templates first, or deactivate it instead.');
    }
    await prisma.collection.delete({ where: { id: collection.id } });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'collection.delete',
      entityType: 'Collection',
      entityId: collection.id,
      metadata: { slug: collection.slug },
      ipAddress: clientIp(req),
    });
    ok(res, { success: true });
  }),
);

const templateListQuerySchema = z.object({
  collection: optionalTrimmed(60),
  search: optionalTrimmed(100),
  active: booleanQuery,
  featured: booleanQuery,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

adminContentRouter.get(
  '/templates',
  validate(templateListQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { collection, search, active, featured } = req.query as unknown as z.infer<typeof templateListQuerySchema>;
    const { page, limit, skip, take } = pagination({ page: Number(req.query.page) || 1, limit: Number(req.query.limit) || 20 });
    const where = {
      ...(active !== undefined ? { isActive: active } : {}),
      ...(featured !== undefined ? { isFeatured: featured } : {}),
      ...(collection ? { collection: { slug: collection } } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' as const } },
              { subtitle: { contains: search, mode: 'insensitive' as const } },
              { category: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [total, templates] = await Promise.all([
      prisma.template.count({ where }),
      prisma.template.findMany({
        where,
        include: { collection: { select: { slug: true, name: true, colorHex: true, accentHex: true } } },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        skip,
        take,
      }),
    ]);
    ok(res, templates.map((template) => serializeTemplate(template)), pageMeta(total, page, limit));
  }),
);

adminContentRouter.post(
  '/templates',
  requireAdminWrite,
  validate(templateCreateSchema),
  asyncHandler(async (req, res) => {
    const collection = await prisma.collection.findUnique({ where: { slug: req.body.collectionSlug } });
    if (!collection) throw ApiError.validation('Choose an existing collection.', { field: 'collectionSlug' });
    const template = await prisma.template.create({
      data: {
        id: `tpl_${req.body.slug.replace(/-/g, '_')}`,
        slug: req.body.slug,
        collectionId: collection.id,
        title: req.body.title,
        subtitle: req.body.subtitle,
        category: req.body.category,
        body: req.body.body,
        coverImageUrl: req.body.coverImageUrl ?? null,
        isPremium: req.body.isPremium ?? false,
        isFeatured: req.body.isFeatured ?? false,
        isActive: req.body.isActive ?? true,
      },
      include: { collection: { select: { slug: true, name: true, colorHex: true, accentHex: true } } },
    });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'template.create',
      entityType: 'Template',
      entityId: template.id,
      metadata: { slug: template.slug },
      ipAddress: clientIp(req),
    });
    created(res, serializeTemplate(template));
  }),
);

adminContentRouter.patch(
  '/templates/:id',
  requireAdminWrite,
  validate(idParamSchema, 'params'),
  validate(templateUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.template.findUnique({ where: { id: req.params.id } });
    if (!existing) throw ApiError.notFound('Template not found.');
    let collectionId: string | undefined;
    if (req.body.collectionSlug) {
      const collection = await prisma.collection.findUnique({ where: { slug: req.body.collectionSlug } });
      if (!collection) throw ApiError.validation('Choose an existing collection.', { field: 'collectionSlug' });
      collectionId = collection.id;
    }
    const template = await prisma.template.update({
      where: { id: existing.id },
      data: {
        ...(collectionId ? { collectionId } : {}),
        ...(req.body.slug !== undefined ? { slug: req.body.slug } : {}),
        ...(req.body.title !== undefined ? { title: req.body.title } : {}),
        ...(req.body.subtitle !== undefined ? { subtitle: req.body.subtitle } : {}),
        ...(req.body.category !== undefined ? { category: req.body.category } : {}),
        ...(req.body.body !== undefined ? { body: req.body.body } : {}),
        ...(req.body.coverImageUrl !== undefined ? { coverImageUrl: req.body.coverImageUrl } : {}),
        ...(req.body.isPremium !== undefined ? { isPremium: req.body.isPremium } : {}),
        ...(req.body.isFeatured !== undefined ? { isFeatured: req.body.isFeatured } : {}),
        ...(req.body.isActive !== undefined ? { isActive: req.body.isActive } : {}),
      },
      include: { collection: { select: { slug: true, name: true, colorHex: true, accentHex: true } } },
    });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'template.update',
      entityType: 'Template',
      entityId: template.id,
      metadata: { changes: req.body },
      ipAddress: clientIp(req),
    });
    ok(res, serializeTemplate(template));
  }),
);

adminContentRouter.delete(
  '/templates/:id',
  requireAdminWrite,
  validate(idParamSchema, 'params'),
  asyncHandler(async (req, res) => {
    const template = await prisma.template.findUnique({ where: { id: req.params.id } });
    if (!template) throw ApiError.notFound('Template not found.');
    await prisma.template.delete({ where: { id: template.id } });
    await recordAudit({
      actorId: req.authUser!.id,
      action: 'template.delete',
      entityType: 'Template',
      entityId: template.id,
      metadata: { slug: template.slug },
      ipAddress: clientIp(req),
    });
    ok(res, { success: true });
  }),
);
