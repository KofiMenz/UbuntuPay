import raw from '@/data/content-catalog.json';
import type { CollectionSlug, Template } from '@/types';

type RawTemplate = {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  isPremium: boolean;
  body: string;
};

type RawCollection = {
  slug: string;
  templates: RawTemplate[];
};

const rawCatalog = raw as { collections: RawCollection[] };

export const templates: Template[] = rawCatalog.collections.flatMap((collection) =>
  collection.templates.map((template) => ({
    id: `tpl_${template.slug.replace(/-/g, '_')}`,
    slug: template.slug,
    collectionSlug: collection.slug as CollectionSlug,
    title: template.title,
    subtitle: template.subtitle,
    category: template.category,
    body: template.body,
    isPremium: template.isPremium,
  })),
);

export const templateById = (id: string | undefined): Template | undefined =>
  templates.find((template) => template.id === id);

export const templatesForCollection = (slug: string): Template[] =>
  templates.filter((template) => template.collectionSlug === slug);

export const featuredTemplates = (): Template[] => [
  templates.find((t) => t.slug === 'gold-birthday-radiance')!,
  templates.find((t) => t.slug === 'blue-congratulations-excellence')!,
  templates.find((t) => t.slug === 'silver-thank-you-heart')!,
  templates.find((t) => t.slug === 'misc-love-always')!,
];

export const templateCount = (slug: string): number => templatesForCollection(slug).length;
