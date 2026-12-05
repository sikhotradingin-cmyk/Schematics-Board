/**
 * HardwareModel model module.
 *
 * Public catalogue of supported hardware families. This table stores
 * descriptive metadata only — coverage summaries, layout counts and tags — and
 * never licensed reference content itself.
 */

import { z } from 'zod';
import type { HardwareModel } from '@prisma/client';
import { prisma } from '@/lib/db';

export const hardwareModelInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, digits and hyphens.'),
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(20).max(500),
  layoutCount: z.number().int().nonnegative().default(0),
  tags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
  published: z.boolean().default(true),
  sortOrder: z.number().int().default(0)
});

export type HardwareModelInput = z.infer<typeof hardwareModelInputSchema>;

export interface PublicHardwareModel {
  slug: string;
  name: string;
  brand: string;
  category: string;
  summary: string;
  layoutCount: number;
  tags: string[];
  sortOrder: number;
}

export function toPublic(model: HardwareModel): PublicHardwareModel {
  return {
    slug: model.slug,
    name: model.name,
    brand: model.brand,
    category: model.category,
    summary: model.summary,
    layoutCount: model.layoutCount,
    tags: model.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    sortOrder: model.sortOrder
  };
}

export async function listPublished(): Promise<PublicHardwareModel[]> {
  const models = await prisma.hardwareModel.findMany({
    where: { published: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
  });
  return models.map(toPublic);
}

export async function findBySlug(
  slug: string
): Promise<PublicHardwareModel | null> {
  const model = await prisma.hardwareModel.findUnique({ where: { slug } });
  if (!model || !model.published) return null;
  return toPublic(model);
}

/** Groups published models by category for the catalogue overview. */
export async function listGroupedByCategory(): Promise<
  { category: string; models: PublicHardwareModel[] }[]
> {
  const models = await listPublished();
  const groups = new Map<string, PublicHardwareModel[]>();

  for (const model of models) {
    const bucket = groups.get(model.category) ?? [];
    bucket.push(model);
    groups.set(model.category, bucket);
  }

  return [...groups.entries()]
    .map(([category, entries]) => ({ category, models: entries }))
    .sort((a, b) => a.category.localeCompare(b.category));
}

export async function upsert(input: HardwareModelInput): Promise<HardwareModel> {
  const data = {
    name: input.name,
    brand: input.brand,
    category: input.category,
    summary: input.summary,
    layoutCount: input.layoutCount,
    tags: input.tags.join(','),
    published: input.published,
    sortOrder: input.sortOrder
  };

  return prisma.hardwareModel.upsert({
    where: { slug: input.slug },
    update: data,
    create: { slug: input.slug, ...data }
  });
}
