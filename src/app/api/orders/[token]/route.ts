/**
 * GET /api/orders/[token]
 *
 * Resolves a signed delivery token to an order summary. The key is included
 * only once the order is PAID. Used by the success page and by the desktop app
 * if it prefers to poll rather than rely on the email.
 */

import { getServerConfig } from '@/lib/config';
import { prisma, isDatabaseConfigured } from '@/lib/db';
import { readDeliveryToken } from '@/lib/license';
import { fail, internalError, ok, getClientIp } from '@/lib/http';
import { consume, RATE_LIMITS } from '@/lib/rate-limit';
import { revealForOrder } from '@/models/LicenseKey';
import type { OrderSummary } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
): Promise<Response> {
  try {
    const limit = consume(
      `order:${getClientIp(request)}`,
      RATE_LIMITS.orderLookup
    );
    if (!limit.allowed) {
      return fail('RATE_LIMITED', 'Too many lookups. Please wait and retry.', 429);
    }

    if (!isDatabaseConfigured()) {
      return fail(
        'PAYMENT_NOT_CONFIGURED',
        'Order lookup is unavailable until the database is connected.',
        503
      );
    }

    const { token } = await context.params;
    const config = getServerConfig();
    const orderId = readDeliveryToken(token, config.license.entitlementTokenSecret);

    if (!orderId) {
      return fail('INVALID_TOKEN', 'This confirmation link is not valid.', 401);
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { license: true }
    });

    if (!order) {
      return fail('ORDER_NOT_FOUND', 'The order could not be found.', 404);
    }

    let licenseKey: string | null = null;
    if (order.status === 'PAID') {
      const revealed = await revealForOrder(order.id, config.license.encryptionSecret);
      licenseKey = revealed?.plaintextKey ?? null;
    }

    const summary: OrderSummary = {
      reference: order.reference,
      status: order.status,
      planCode: order.planCode,
      amountCents: order.amountCents,
      currency: order.currency,
      customerEmail: order.customerEmail,
      paidAt: order.paidAt ? order.paidAt.toISOString() : null,
      licenseKey,
      licenseKeyLast4: order.license?.keyLast4 ?? null
    };

    return ok(summary);
  } catch (error) {
    return internalError('order-lookup', error);
  }
}
