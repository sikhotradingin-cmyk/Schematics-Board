'use server';

import { redirect } from 'next/navigation';
import { getServerConfig } from '@/lib/config';
import { getPlan, isPlanCode } from '@/data/plans';
import { getPlanPrice, isSupportedCurrency } from '@/data/currencies';
import { createDeliveryToken } from '@/lib/license';
import { settlePaymentEvent } from '@/lib/settlement';
import { isDatabaseConfigured } from '@/lib/db';
import type { WebhookEvent } from '@/lib/payment-gateway';

/**
 * Simulated provider confirmation for the sandbox checkout page.
 *
 * It builds the same normalised event a real gateway would send and runs the
 * shared settlement path. Guarded so it can never execute when a real provider
 * is configured.
 */
export async function confirmSandboxPayment(formData: FormData): Promise<void> {
  const config = getServerConfig();

  if (config.payment.provider !== 'sandbox') {
    throw new Error('Sandbox confirmation is only available with PAYMENT_PROVIDER=sandbox.');
  }
  if (!isDatabaseConfigured()) {
    throw new Error('The database is not configured, so the sandbox cannot settle an order.');
  }

  const reference = String(formData.get('reference') ?? '').trim();
  const planCode = String(formData.get('plan') ?? '').trim();
  const requestedCurrency = String(formData.get('currency') ?? '').trim();

  if (!reference || !isPlanCode(planCode)) {
    throw new Error('The sandbox checkout is missing its order reference or plan.');
  }

  const plan = getPlan(planCode);
  const price = getPlanPrice(
    plan.code,
    isSupportedCurrency(requestedCurrency) ? requestedCurrency : 'USD'
  );

  // Mirrors a real provider: the settled amount comes from the price table,
  // never from the browser.
  const event: WebhookEvent = {
    transactionId: `sbx_${reference}_${Date.now()}`,
    orderReference: reference,
    status: 'paid',
    amountCents: price.amountCents,
    currency: price.currency
  };

  const outcome = await settlePaymentEvent(event);

  if (outcome.kind === 'not_found' || outcome.kind === 'amount_mismatch') {
    throw new Error(`Sandbox settlement could not complete (${outcome.kind}).`);
  }

  const orderId = 'orderId' in outcome ? outcome.orderId : null;
  const token = orderId
    ? createDeliveryToken(orderId, config.license.entitlementTokenSecret)
    : '';

  redirect(token ? `/checkout/success?token=${encodeURIComponent(token)}` : '/checkout/success');
}
