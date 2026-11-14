import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, ok } from '../lib/http';
import { ApiError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { serializeTemplate } from '../lib/serialize';
import { validate } from '../middleware/validate';
import { booleanQuery, optionalTrimmed } from '../schemas/common';

export const templatesRouter = Router();

const listQuerySchema = z.object({
  collection: optionalTrimmed(60),
  search: optionalTrimmed(100),
  featured: booleanQuery,
});

templatesRouter.get(
  '/',
  validate(listQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { collection, search, featured } = req.query as unknown as z.infer<typeof listQuerySchema>;
    const templates = await prisma.template.findMany({
      where: {
        isActive: true,
        ...(collection ? { collection: { slug: collection, isActive: true } } : {}),
        ...(featured ? { isFeatured: true } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { subtitle: { contains: search, mode: 'insensitive' } },
                { category: { contains: search, mode: 'insensitive' } },
                { body: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { collection: { select: { slug: true, name: true, colorHex: true, accentHex: true } } },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'asc' }],
      take: 100,
    });
    ok(res, templates.map((template) => serializeTemplate(template)));
  }),
);

templatesRouter.get(
  '/:id',
  validate(z.object({ id: z.string().min(1).max(64) }), 'params'),
  asyncHandler(async (req, res) => {
    const template = await prisma.template.findFirst({
      where: { id: req.params.id, isActive: true },
      include: { collection: { select: { slug: true, name: true, colorHex: true, accentHex: true } } },
    });
    if (!template) throw ApiError.notFound('That template could not be found.');
    ok(res, serializeTemplate(template));
  }),
);
