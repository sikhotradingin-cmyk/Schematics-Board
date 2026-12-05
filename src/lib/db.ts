/**
 * Prisma client singleton.
 *
 * Next.js hot reload re-executes modules, so the client is cached on the
 * global object in development to avoid exhausting database connections.
 */

import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var __schematicsPrisma: PrismaClient | undefined;
}

function createClient(): PrismaClient {
  return new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['warn', 'error']
        : ['error']
  });
}

export const prisma: PrismaClient =
  global.__schematicsPrisma ?? createClient();

if (process.env.NODE_ENV !== 'production') {
  global.__schematicsPrisma = prisma;
}

/** Reports whether a database connection string is present. */
export function isDatabaseConfigured(): boolean {
  return Boolean((process.env.DATABASE_URL ?? '').trim());
}
