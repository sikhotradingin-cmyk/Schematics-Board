/**
 * Payment gateway unit tests.
 *
 * Exercises the sandbox adapter end to end and verifies that real providers
 * fail closed without keys. The config module is mocked so no environment
 * variables or database are required.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlanSummary } from '@/types';
import type { PlanPrice } from '@/data/currencies';

const SITE_URL = 'https://example.test';
const HASH_SECRET = 'sandbox-signing-secret';

/** Mutable config used by the mocked `getServerConfig`. */
const mockConfig = {
  public: { siteUrl: SITE_URL },
  payment: {
    provider: 'sandbox' as 'sandbox' | 'stripe' | 'razorpay' | 'paypal',
    publicKey: '',
    secretKey: '',
    webhookSecret: '',
    currency: 'USD',
    configured: true
  },
  license: {
    hashSecret: HASH_SECRET,
    encryptionSecret: 'f'.repeat(64),
    entitlementTokenSecret: 'token-secret',
    sixMonthDeviceLimit: 2,
    lifetimeDeviceLimit: 3,
    sixMonthPlanDays: 180,
    expiryGraceDays: 3
  }
};

vi.mock('@/lib/config', () => ({
  getServerConfig: () => mockConfig
}));

const plan: PlanSummary = {
  code: 'SIX_MONTH',
  name: '6-Month Access',
  tagline: 'Test plan',
  price: 20,
  priceCents: 2000,
  currency: 'USD',
  periodLabel: '6 months',
  validityDays: 180,
  deviceLimit: 2,
  note: 'Test',
  features: []
};

/** Authoritative price passed into every adapter call by the checkout route. */
const sandboxPrice: PlanPrice = {
  currency: 'USD',
  amountCents: 2000,
  display: '$20'
};

async function loadGatewayModule() {
  const mod = await import('@/lib/payment-gateway');
  mod.__resetGatewayCache();
  return mod;
}

describe('sandbox gateway', () => {
  beforeEach(() => {
    mockConfig.payment.provider = 'sandbox';
    mockConfig.payment.secretKey = '';
    mockConfig.payment.webhookSecret = '';
  });

  afterEach(async () => {
    const mod = await loadGatewayModule();
    mod.__resetGatewayCache();
  });

  it('reports itself as configured without any keys', async () => {
    const { getPaymentGateway } = await loadGatewayModule();
    const gateway = getPaymentGateway();
    expect(gateway.id).toBe('sandbox');
    expect(gateway.isConfigured()).toBe(true);
  });

  it('creates a checkout session pointing at the internal sandbox page', async () => {
    const { getPaymentGateway } = await loadGatewayModule();
    const gateway = getPaymentGateway();

    const session = await gateway.createCheckout({
      orderReference: 'SB-2026-000001',
      plan,
          price: sandboxPrice,
      customerEmail: 'tech@example.test',
      successUrl: `${SITE_URL}/checkout/success`,
      cancelUrl: `${SITE_URL}/checkout/cancel`
    });

    expect(session.url.startsWith(`${SITE_URL}/checkout/sandbox?`)).toBe(true);
    expect(session.url).toContain('reference=SB-2026-000001');
    expect(session.url).toContain('plan=SIX_MONTH');
    // The authoritative price is passed through, URL-encoded ($20 → %2420).
    expect(session.url).toContain(`amount=${encodeURIComponent('$20')}`);
    expect(session.url).toContain('currency=USD');
    expect(session.providerSessionId).toBe('sbx_session_SB-2026-000001');
  });

  it('accepts a correctly signed webhook payload', async () => {
    const { getPaymentGateway } = await loadGatewayModule();
    const gateway = getPaymentGateway();

    const body = JSON.stringify({
      transactionId: 'txn_001',
      orderReference: 'SB-2026-000001',
      status: 'paid',
      amountCents: 2000,
      currency: 'USD'
    });

    const headers = new Headers({ 'x-sandbox-signature': sign(body) });
    const event = await gateway.verifyWebhook(body, headers);

    expect(event).toMatchObject({
      transactionId: 'txn_001',
      orderReference: 'SB-2026-000001',
      status: 'paid',
      amountCents: 2000,
      currency: 'USD'
    });
  });

  it('rejects a webhook with a bad signature', async () => {
    const { getPaymentGateway, PaymentGatewayError } = await loadGatewayModule();
    const gateway = getPaymentGateway();

    const body = JSON.stringify({
      transactionId: 'txn_001',
      orderReference: 'SB-2026-000001',
      status: 'paid',
      amountCents: 2000,
      currency: 'USD'
    });

    await expect(
      gateway.verifyWebhook(body, new Headers({ 'x-sandbox-signature': 'wrong' }))
    ).rejects.toBeInstanceOf(PaymentGatewayError);
  });

  it('rejects a webhook with no signature header', async () => {
    const { getPaymentGateway } = await loadGatewayModule();
    const gateway = getPaymentGateway();

    const body = JSON.stringify({
      transactionId: 'txn_001',
      orderReference: 'SB-2026-000001',
      status: 'paid',
      amountCents: 2000,
      currency: 'USD'
    });

    await expect(gateway.verifyWebhook(body, new Headers())).rejects.toThrow(
      /signature/i
    );
  });

  it('rejects a payload missing the order reference', async () => {
    const { getPaymentGateway } = await loadGatewayModule();
    const gateway = getPaymentGateway();

    const body = JSON.stringify({
      transactionId: 'txn_001',
      orderReference: '',
      status: 'paid',
      amountCents: 2000,
      currency: 'USD'
    });

    await expect(
      gateway.verifyWebhook(
        body,
        new Headers({ 'x-sandbox-signature': sign(body) })
      )
    ).rejects.toThrow(/order reference/i);
  });
});

describe('status mapping', () => {
  const cases: { sent: string; expected: string }[] = [
    { sent: 'paid', expected: 'paid' },
    { sent: 'succeeded', expected: 'paid' },
    { sent: 'complete', expected: 'paid' },
    { sent: 'pending', expected: 'pending' },
    { sent: 'processing', expected: 'pending' },
    { sent: 'failed', expected: 'failed' },
    { sent: 'cancelled', expected: 'failed' },
    { sent: 'refunded', expected: 'refunded' }
  ];

  for (const testCase of cases) {
    it(`maps "${testCase.sent}" to "${testCase.expected}"`, async () => {
      mockConfig.payment.provider = 'sandbox';
      const { getPaymentGateway } = await loadGatewayModule();
      const gateway = getPaymentGateway();

      const body = JSON.stringify({
        transactionId: 'txn_x',
        orderReference: 'SB-2026-000009',
        status: testCase.sent,
        amountCents: 20000,
        currency: 'USD'
      });

      const event = await gateway.verifyWebhook(
        body,
        new Headers({ 'x-sandbox-signature': sign(body) })
      );

      expect(event.status).toBe(testCase.expected);
    });
  }

  it('refuses an unknown provider status', async () => {
    mockConfig.payment.provider = 'sandbox';
    const { getPaymentGateway } = await loadGatewayModule();
    const gateway = getPaymentGateway();

    const body = JSON.stringify({
      transactionId: 'txn_x',
      orderReference: 'SB-2026-000009',
      status: 'teleported',
      amountCents: 20000,
      currency: 'USD'
    });

    await expect(
      gateway.verifyWebhook(body, new Headers({ 'x-sandbox-signature': sign(body) }))
    ).rejects.toThrow(/unrecognised provider status/i);
  });
});

describe('real provider adapters', () => {
  afterEach(async () => {
    const mod = await loadGatewayModule();
    mod.__resetGatewayCache();
  });

  for (const provider of ['stripe', 'razorpay', 'paypal'] as const) {
    it(`selects the ${provider} adapter and fails closed without keys`, async () => {
      mockConfig.payment.provider = provider;
      mockConfig.payment.secretKey = '';
      mockConfig.payment.webhookSecret = '';

      const { getPaymentGateway, PaymentGatewayError } = await loadGatewayModule();
      const gateway = getPaymentGateway();

      expect(gateway.id).toBe(provider);
      expect(gateway.isConfigured()).toBe(false);

      await expect(
        gateway.createCheckout({
          orderReference: 'SB-2026-000002',
          plan,
          price: sandboxPrice,
          customerEmail: 'tech@example.test',
          successUrl: `${SITE_URL}/checkout/success`,
          cancelUrl: `${SITE_URL}/checkout/cancel`
        })
      ).rejects.toBeInstanceOf(PaymentGatewayError);
    });
  }

  it('still requires the IMPLEMENT block even when keys are present', async () => {
    mockConfig.payment.provider = 'stripe';
    mockConfig.payment.secretKey = 'sk_test_dummy';
    mockConfig.payment.webhookSecret = 'whsec_dummy';

    const { getPaymentGateway } = await loadGatewayModule();
    const gateway = getPaymentGateway();

    expect(gateway.isConfigured()).toBe(true);

    await expect(
      gateway.createCheckout({
        orderReference: 'SB-2026-000003',
        plan,
          price: sandboxPrice,
        customerEmail: 'tech@example.test',
        successUrl: `${SITE_URL}/checkout/success`,
        cancelUrl: `${SITE_URL}/checkout/cancel`
      })
    ).rejects.toThrow(/IMPLEMENT block/i);
  });
});

/** Mirrors the sandbox signature scheme so tests do not import internals. */
function sign(payload: string): string {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createHmac } = require('node:crypto') as typeof import('node:crypto');
  return createHmac('sha256', HASH_SECRET).update(payload, 'utf8').digest('base64url');
}
