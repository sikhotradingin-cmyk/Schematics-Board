/**
 * POST /api/webhooks/payment
 *
 * Provider-agnostic webhook handler. The adapter verifies the signature, then
 * `settlePaymentEvent` applies the outcome. Idempotency comes from the unique
 * `providerTxnId` plus the idempotent `issueForOrder`.
 */

import { getPaymentGateway, PaymentGatewayError } from '@/lib/payment-gateway';
import { fail, internalError, ok, getClientIp } from '@/lib/http';
import { isDatabaseConfigured } from '@/lib/db';
import { consume, RATE_LIMITS } from '@/lib/rate-limit';
import { settlePaymentEvent } from '@/lib/settlement';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  try {
    const limit = consume(`webhook:${getClientIp(request)}`, RATE_LIMITS.webhook);
    if (!limit.allowed) {
      return fail('RATE_LIMITED', 'Too many webhook deliveries.', 429);
    }

    if (!isDatabaseConfigured()) {
      console.error('[webhook] DATABASE_URL is not configured; event dropped.');
      return fail(
        'PAYMENT_NOT_CONFIGURED',
        'The licence service is not ready to record payments.',
        503
      );
    }

    const rawBody = await request.text();
    if (!rawBody) {
      return fail('INVALID_JSON', 'The webhook body was empty.', 400);
    }

    const gateway = getPaymentGateway();
    const event = await gateway.verifyWebhook(rawBody, request.headers);
    const outcome = await settlePaymentEvent(event);

    if (outcome.kind === 'not_found') {
      console.warn(`[webhook] Unknown order reference: ${event.orderReference}`);
      // Acknowledge so the provider does not retry a reference we cannot match.
      return ok({ received: true, matched: false });
    }

    return ok({
      received: true,
      matched: outcome.kind !== 'amount_mismatch',
      outcome: outcome.kind
    });
  } catch (error) {
    if (error instanceof PaymentGatewayError) {
      if (error.code === 'INVALID_SIGNATURE') {
        return fail('INVALID_SIGNATURE', 'Webhook signature verification failed.', 401);
      }
      return fail('PAYMENT_PROVIDER_ERROR', error.message, 502);
    }
    return internalError('webhook', error);
  }
}

export function GET(): Response {
  return fail('METHOD_NOT_ALLOWED', 'Webhooks must be delivered with POST.', 405);
}
