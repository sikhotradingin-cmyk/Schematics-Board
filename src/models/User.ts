/**
 * User model module.
 *
 * Customers are created lazily on first purchase, keyed by email. This module
 * owns the zod shape, the public projection and the repository functions so
 * route handlers never build Prisma queries inline.
 */

import { z } from 'zod';
import type { User } from '@prisma/client';
import { prisma } from '@/lib/db';

/** Input accepted when resolving a customer from a checkout request. */
export const userInputSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  fullName: z.string().trim().max(120).optional(),
  country: z.string().trim().max(2).optional()
});

export type UserInput = z.infer<typeof userInputSchema>;

/** Safe projection — excludes nothing sensitive today, but keeps the seam. */
export interface PublicUser {
  id: string;
  email: string;
  fullName: string | null;
  createdAt: string;
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    createdAt: user.createdAt.toISOString()
  };
}

/**
 * Finds a customer by email or creates one. Name is only filled on creation so
 * a later checkout with a blank name cannot erase an existing record.
 */
export async function findOrCreateByEmail(input: UserInput): Promise<User> {
  const email = input.email.toLowerCase();
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      fullName: input.fullName?.trim() || null,
      country: input.country?.toUpperCase() || null
    }
  });
}

export async function findById(id: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { id } });
}

/** Total purchases for support conversations. */
export async function countOrders(userId: string): Promise<number> {
  return prisma.order.count({ where: { userId } });
}
