/**
 * POST /api/checkout
 *
 * Creates a pending order from a validated plan code and returns the gateway's
 * hosted checkout URL. The amount is always resolved server-side from the plan
 * catalogue — the client never submits a price.
 */

import { getPlan, isPlanCode } from '@/data/plans';
import { getPlanPrice } from '@/data/currencies';
import { getServerConfig } from '@/lib/config';
import { getPaymentGateway, PaymentGatewayError } from '@/lib/payment-gateway';
import { consume, RATE_LIMITS } from '@/lib/rate-limit';
import { fail, getClientIp, internalError, ok, readJson } from '@/lib/http';
import { checkoutRequestSchema, formatZodError } from '@/lib/validation';
import { absoluteUrl } from '@/lib/public-config';
import { isDatabaseConfigured } from '@/lib/db';
import { findOrCreateByEmail } from '@/models/User';
import { attachProviderSession, createPending } from '@/models/Order';
import type { CheckoutResult } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  try {
    const ip = getClientIp(request);
    const limit = consume(`checkout:${ip}`, RATE_LIMITS.checkout);
    if (!limit.allowed) {
      return fail(
        'RATE_LIMITED',
        'Too many checkout attempts. Please wait a few minutes and try again.',
        429
      );
    }

    const body = await readJson(request);
    if (!body.ok) {
      return fail('INVALID_JSON', 'The request body must be valid JSON.', 400);
    }

    const parsed = checkoutRequestSchema.safeParse(body.value);
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', formatZodError(parsed.error), 422);
    }

    if (!isPlanCode(parsed.data.planCode)) {
      return fail('UNSUPPORTED_PLAN', 'The selected plan is not available.', 422);
    }

    if (!isDatabaseConfigured()) {
      return fail(
        'PAYMENT_NOT_CONFIGURED',
        'Checkout is not available until the database is connected. Set DATABASE_URL and run the database setup.',
        503
      );
    }

    const config = getServerConfig();
    const gateway = getPaymentGateway();

    if (!gateway.isConfigured()) {
      return fail(
        'PAYMENT_NOT_CONFIGURED',
        'The payment gateway is selected but its keys are missing. Add the gateway keys or use the sandbox provider.',
        503
      );
    }

    const plan = getPlan(parsed.data.planCode);

    // Currency is a preference; the amount always comes from the price table.
    const price = getPlanPrice(plan.code, parsed.data.currency);

    // Create the customer first so the order can be linked where possible.
    const user = await findOrCreateByEmail({
      email: parsed.data.email,
      fullName: parsed.data.name
    });

    const { order } = await createPending(
      {
        planCode: plan.code,
        amountCents: price.amountCents,
        currency: price.currency,
        customerEmail: parsed.data.email,
        customerName: parsed.data.name,
        provider: gateway.id
      },
      {
        userId: user.id,
        deliveryTokenSecret: config.license.entitlementTokenSecret
      }
    );

    const successPath =
      parsed.data.successPath?.trim() || '/checkout/success';
    const cancelPath = parsed.data.cancelPath?.trim() || '/checkout/cancel';

    // The gateway appends its own reference; we pass our order reference so the
    // webhook can reconcile the payment back to this order.
    const session = await gateway.createCheckout({
      orderReference: order.reference,
      plan,
      price,
      customerEmail: parsed.data.email,
      customerName: parsed.data.name,
      successUrl: `${absoluteUrl(successPath)}?reference=${encodeURIComponent(order.reference)}`,
      cancelUrl: `${absoluteUrl(cancelPath)}?reference=${encodeURIComponent(order.reference)}`
    });

    await attachProviderSession(order.id, session.providerSessionId);

    const result: CheckoutResult = {
      orderReference: order.reference,
      checkoutUrl: session.url,
      provider: gateway.id,
      amountCents: price.amountCents,
      currency: price.currency
    };

    return ok(result, 201);
  } catch (error) {
    if (error instanceof PaymentGatewayError) {
      if (error.code === 'PAYMENT_NOT_CONFIGURED') {
        return fail('PAYMENT_NOT_CONFIGURED', error.message, 503);
      }
      return fail('PAYMENT_PROVIDER_ERROR', error.message, 502);
    }
    return internalError('checkout', error);
  }
}

/** Explicit rejection keeps the API honest about supported methods. */
export function GET(): Response {
  return fail('METHOD_NOT_ALLOWED', 'Use POST to start a checkout.', 405);
}
