import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const guides = defineCollection({
  loader: glob({ base: './src/content/guides', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum(['Basics', 'Export', 'Troubleshooting']),
    order: z.number(),
    keywords: z.array(z.string()).default([]),
    related: z.array(reference('guides')).min(1),
  }),
});

export const collections = { guides };
