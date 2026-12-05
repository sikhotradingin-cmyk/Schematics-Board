/**
 * GET /api/health
 *
 * Reports configuration readiness without exposing secret values. Safe to call
 * during deployment to confirm the gateway and licence secrets are in place.
 *
 * Only `required` checks gate readiness (HTTP 503). Optional publishing details,
 * such as the installer link, are reported for visibility but never mark the
 * service unhealthy — an unpublished download URL is a legitimate state.
 */

import { fail, ok, getHeader, internalError } from '@/lib/http';
import { inspectConfiguration } from '@/lib/config';
import { isDatabaseConfigured } from '@/lib/db';
import type { HealthCheck } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  try {
    const configChecks = inspectConfiguration();

    // Optionally confirm the database responds, but only when a token is
    // supplied so an anonymous caller cannot probe infrastructure.
    const token = getHeader(request, 'x-health-token');
    const expected = (process.env.HEALTH_CHECK_TOKEN ?? '').trim();
    const liveChecks: HealthCheck[] = [...configChecks];

    if (expected && token && token === expected && isDatabaseConfigured()) {
      try {
        const { prisma } = await import('@/lib/db');
        const started = Date.now();
        await prisma.$queryRaw`SELECT 1`;
        liveChecks.push({
          name: 'database_query',
          ok: true,
          detail: `Database responded in ${Date.now() - started}ms`
        });
      } catch {
        liveChecks.push({
          name: 'database_query',
          ok: false,
          detail: 'Database did not respond to a test query'
        });
      }
    }

    const blocking = configChecks.filter((check) => check.required && !check.ok);
    const warnings = liveChecks.filter((check) => !check.ok);

    // A failed live database query is fatal; config checks only fail when
    // they are marked required.
    const databaseQueryFailed = liveChecks.some(
      (check) => check.name === 'database_query' && !check.ok
    );

    if (blocking.length > 0 || databaseQueryFailed) {
      return fail(
        'PAYMENT_NOT_CONFIGURED',
        'One or more required configuration checks failed. See the checks array for details.',
        503
      );
    }

    return ok({
      status: warnings.length === 0 ? 'ok' : 'ok_with_warnings',
      checks: liveChecks
    });
  } catch (error) {
    return internalError('health', error);
  }
}
