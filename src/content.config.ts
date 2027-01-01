import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { guideSlugs } from './i18n/locale';

const guides = defineCollection({
  loader: glob({ base: './src/content/guides', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum(['Basics', 'Export', 'Troubleshooting']),
    order: z.number(),
    keywords: z.array(z.string()).default([]),
    related: z.array(z.enum(guideSlugs)).min(1),
  }),
});

const information = defineCollection({
  loader: glob({ base: './src/content/info', pattern: '**/*.md' }),
  schema: z.object({}),
});

export const collections = { guides, information };
