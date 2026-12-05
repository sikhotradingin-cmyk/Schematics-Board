/**
 * Settlement core.
 *
 * Shared by the webhook route and the sandbox checkout page so order
 * settlement and licence issuance exist in exactly one place. Both callers are
 * responsible for authenticating the event before reaching this function.
 */

import { getServerConfig } from '@/lib/config';
import type { WebhookEvent } from '@/lib/payment-gateway';
import {
  findByReference,
  markFailed,
  markPaid,
  markRefunded
} from '@/models/Order';
import { issueForOrder } from '@/models/LicenseKey';

export type SettlementOutcome =
  | { kind: 'not_found' }
  | { kind: 'amount_mismatch' }
  | { kind: 'failed_order' }
  | { kind: 'refunded_order' }
  | { kind: 'pending' }
  | { kind: 'duplicate'; orderId: string }
  | { kind: 'issued'; orderId: string; licenseId: string };

/**
 * Applies a verified gateway event to order state and issues a licence when
 * the payment is confirmed.
 */
export async function settlePaymentEvent(
  event: WebhookEvent
): Promise<SettlementOutcome> {
  const config = getServerConfig();
  const order = await findByReference(event.orderReference);

  if (!order) {
    return { kind: 'not_found' };
  }

  if (event.status === 'failed') {
    await markFailed(order.id);
    return { kind: 'failed_order' };
  }

  if (event.status === 'refunded') {
    await markRefunded(order.id);
    return { kind: 'refunded_order' };
  }

  if (event.status === 'pending') {
    return { kind: 'pending' };
  }

  // Paid: the amount and currency must match the plan we quoted.
  if (
    event.amountCents !== order.amountCents ||
    event.currency.toUpperCase() !== order.currency.toUpperCase()
  ) {
    console.error(
      `[settlement] Amount mismatch for ${order.reference}: expected ${order.amountCents} ${order.currency}, received ${event.amountCents} ${event.currency}`
    );
    return { kind: 'amount_mismatch' };
  }

  const settled = await markPaid({
    orderId: order.id,
    providerTxnId: event.transactionId,
    amountCents: event.amountCents,
    currency: event.currency
  });

  if (settled === null) {
    return { kind: 'duplicate', orderId: order.id };
  }

  const issued = await issueForOrder({
    orderId: settled.id,
    userId: settled.userId,
    planCode: settled.planCode,
    hashSecret: config.license.hashSecret,
    encryptionSecret: config.license.encryptionSecret,
    sixMonthDeviceLimit: config.license.sixMonthDeviceLimit,
    lifetimeDeviceLimit: config.license.lifetimeDeviceLimit,
    sixMonthPlanDays: config.license.sixMonthPlanDays
  });

  return { kind: 'issued', orderId: settled.id, licenseId: issued.license.id };
}
