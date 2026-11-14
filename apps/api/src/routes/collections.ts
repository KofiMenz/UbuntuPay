import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, ok } from '../lib/http';
import { ApiError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { serializeCollection } from '../lib/serialize';
import { validate } from '../middleware/validate';

export const collectionsRouter = Router();

collectionsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const collections = await prisma.collection.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { templates: { where: { isActive: true } } } } },
    });
    ok(res, collections.map((collection) => serializeCollection(collection)));
  }),
);

collectionsRouter.get(
  '/:slug',
  validate(z.object({ slug: z.string().min(1).max(60) }), 'params'),
  asyncHandler(async (req, res) => {
    const collection = await prisma.collection.findFirst({
      where: { slug: req.params.slug, isActive: true },
      include: {
        templates: { where: { isActive: true }, orderBy: [{ isFeatured: 'desc' }, { createdAt: 'asc' }] },
        _count: { select: { templates: { where: { isActive: true } } } },
      },
    });
    if (!collection) throw ApiError.notFound('That collection could not be found.');
    ok(res, serializeCollection(collection, true, collection.templates));
  }),
);
