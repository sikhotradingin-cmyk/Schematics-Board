/**
 * HTTP-level end-to-end verification against the running dev server.
 *
 * Unlike `sandbox-smoke.ts` (which calls the domain modules directly), this
 * script talks to the application exactly as a browser or the desktop client
 * would, so it validates routing, validation, rate limiting, serialisation and
 * response envelopes:
 *
 *   POST /api/checkout
 *   POST /api/webhooks/payment   (signed sandbox payload)
 *   GET  /api/orders/[token]
 *   POST /api/license/activate   (x3 — third must hit the device limit)
 *   POST /api/license/verify
 *
 * Run with: npx tsx scripts/verify-flow.ts
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadEnv(): void {
  try {
    const contents = readFileSync(resolve(process.cwd(), '.env'), 'utf8');
    for (const rawLine of contents.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const separator = line.indexOf('=');
      if (separator <= 0) continue;
      const key = line.slice(0, separator).trim();
      const value = line.slice(separator + 1).trim();
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch {
    /* rely on ambient env */
  }
}

loadEnv();

const BASE = process.env.SMOKE_BASE_URL ?? 'http://localhost:3000';

let passed = 0;
let failed = 0;

function check(name: string, ok: boolean, detail = ''): void {
  if (ok) {
    passed += 1;
    console.log(`  [PASS] ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed += 1;
    console.log(`  [FAIL] ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function postJson(path: string, body: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body)
  });
  const text = await response.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* leave null */
  }
  return { status: response.status, json, text };
}

async function main(): Promise<void> {
  console.log(`\nSchematics Board — HTTP flow verification (${BASE})\n`);

  const { getServerConfig } = await import('../src/lib/config');
  const { createDeliveryToken, signWebhookPayload } = await import('../src/lib/license');
  const { prisma } = await import('../src/lib/db');

  const config = getServerConfig();
  const email = `flow+${Date.now()}@schematicsboard.test`;
  let orderId: string | null = null;
  let userId: string | null = null;

  try {
    // ---- 1. Checkout -----------------------------------------------------
    const checkout = await postJson('/api/checkout', {
      planCode: 'SIX_MONTH',
      email,
      name: 'HTTP Flow'
    });

    const checkoutData = (checkout.json as { data?: { orderReference?: string; checkoutUrl?: string } })
      ?.data;

    check('POST /api/checkout returns 201', checkout.status === 201, `status=${checkout.status}`);
    check(
      'checkout returns an order reference',
      Boolean(checkoutData?.orderReference),
      checkoutData?.orderReference
    );
    check(
      'checkout returns a sandbox URL',
      Boolean(checkoutData?.checkoutUrl?.includes('/checkout/sandbox')),
      checkoutData?.checkoutUrl?.slice(0, 60)
    );

    const reference = checkoutData?.orderReference;
    if (!reference) throw new Error('No order reference returned; cannot continue.');

    // ---- 2. Signed webhook ----------------------------------------------
    const event = {
      transactionId: `http_${reference}`,
      orderReference: reference,
      status: 'paid',
      amountCents: 2000,
      currency: 'USD'
    };
    const rawBody = JSON.stringify(event);
    const signature = signWebhookPayload(rawBody, config.license.hashSecret);

    const webhookResponse = await fetch(`${BASE}/api/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-sandbox-signature': signature
      },
      body: rawBody
    });
    const webhookJson = (await webhookResponse.json()) as {
      data?: { matched?: boolean; outcome?: string };
    };

    check(
      'POST /api/webhooks/payment accepts a signed event',
      webhookResponse.status === 200,
      `status=${webhookResponse.status}`
    );
    check(
      'webhook reported a matched, issued outcome',
      webhookJson.data?.outcome === 'issued',
      webhookJson.data?.outcome
    );

    // ---- 3. Signature rejection -----------------------------------------
    const badResponse = await fetch(`${BASE}/api/webhooks/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-sandbox-signature': 'definitely-not-valid'
      },
      body: rawBody
    });
    check(
      'webhook rejects a forged signature with 401',
      badResponse.status === 401,
      `status=${badResponse.status}`
    );

    // ---- 4. Order lookup via signed delivery token ----------------------
    const order = await prisma.order.findUnique({ where: { reference } });
    orderId = order?.id ?? null;
    userId = order?.userId ?? null;
    check('order exists in the database', Boolean(order), order?.status);

    const deliveryToken = createDeliveryToken(
      order!.id,
      config.license.entitlementTokenSecret
    );
    const orderLookup = await fetch(`${BASE}/api/orders/${encodeURIComponent(deliveryToken)}`);
    const orderJson = (await orderLookup.json()) as {
      data?: { status?: string; licenseKey?: string; planCode?: string };
    };

    check(
      'GET /api/orders/[token] returns the paid order',
      orderLookup.status === 200 && orderJson.data?.status === 'PAID',
      orderJson.data?.status
    );

    const licenseKey = orderJson.data?.licenseKey;
    check(
      'order lookup reveals the licence key after payment',
      Boolean(licenseKey && licenseKey.split('-').length === 5),
      licenseKey
    );

    check(
      'licence is bound to the 6-month plan',
      orderJson.data?.planCode === 'SIX_MONTH',
      orderJson.data?.planCode
    );

    if (!licenseKey) throw new Error('No licence key returned; cannot continue.');

    // ---- 5. Device activation -------------------------------------------
    const device1 = await postJson('/api/license/activate', {
      licenseKey,
      deviceId: 'http-bench-device-0001',
      deviceLabel: 'HTTP Bench A',
      platform: 'windows'
    });
    const activation1 = (device1.json as {
      data?: { active?: boolean; entitlementToken?: string; deviceLimit?: number };
    })?.data;

    check(
      'POST /api/license/activate succeeds for device 1',
      device1.status === 200 && activation1?.active === true,
      `status=${device1.status}`
    );
    check(
      'activation returns an entitlement token',
      Boolean(activation1?.entitlementToken)
    );

    const device2 = await postJson('/api/license/activate', {
      licenseKey,
      deviceId: 'http-bench-device-0002',
      deviceLabel: 'HTTP Bench B'
    });
    check(
      'second device activates within the plan limit',
      device2.status === 200,
      `status=${device2.status}`
    );

    const device3 = await postJson('/api/license/activate', {
      licenseKey,
      deviceId: 'http-bench-device-0003',
      deviceLabel: 'HTTP Bench C'
    });
    const device3Json = device3.json as { error?: { code?: string } };
    check(
      'third device is refused with DEVICE_LIMIT_REACHED',
      device3.status === 409 && device3Json.error?.code === 'DEVICE_LIMIT_REACHED',
      `status=${device3.status} code=${device3Json.error?.code}`
    );

    // ---- 6. Verification -------------------------------------------------
    const verify = await postJson('/api/license/verify', {
      licenseKey,
      deviceId: 'http-bench-device-0001',
      entitlementToken: activation1?.entitlementToken
    });
    const verifyJson = (verify.json as {
      data?: { active?: boolean; planCode?: string; daysRemaining?: number };
    })?.data;

    check(
      'POST /api/license/verify reports an active entitlement',
      verify.status === 200 && verifyJson?.active === true,
      `status=${verify.status}`
    );
    check(
      'verify reports the remaining validity',
      typeof verifyJson?.daysRemaining === 'number' && verifyJson.daysRemaining > 170,
      `${verifyJson?.daysRemaining} days`
    );

    // ---- 7. Negative cases ----------------------------------------------
    const badKey = await postJson('/api/license/activate', {
      licenseKey: `${licenseKey.slice(0, -1)}Z`,
      deviceId: 'http-bench-device-9999'
    });
    const badKeyJson = badKey.json as { error?: { code?: string } };
    check(
      'a tampered key is rejected before any lookup',
      badKey.status === 422 && badKeyJson.error?.code === 'INVALID_LICENSE_KEY',
      `status=${badKey.status}`
    );

    const unknownDevice = await postJson('/api/license/verify', {
      licenseKey,
      deviceId: 'http-never-activated-device'
    });
    const unknownJson = unknownDevice.json as { error?: { code?: string } };
    check(
      'verify refuses a device that was never activated',
      unknownDevice.status === 409 && unknownJson.error?.code === 'DEVICE_MISMATCH',
      `status=${unknownDevice.status} code=${unknownJson.error?.code}`
    );

    const fakeToken = createDeliveryToken('not-a-real-order', 'wrong-secret');
    const badOrder = await fetch(`${BASE}/api/orders/${encodeURIComponent(fakeToken)}`);
    const badOrderJson = (await badOrder.json()) as { error?: { code?: string } };
    check(
      'order lookup rejects a token signed with the wrong secret',
      badOrder.status === 401 && badOrderJson.error?.code === 'INVALID_TOKEN',
      `status=${badOrder.status}`
    );
  } catch (error) {
    check('flow completed', false, error instanceof Error ? error.message : String(error));
  } finally {
    try {
      if (orderId) await prisma.order.delete({ where: { id: orderId } });
      if (userId) await prisma.user.delete({ where: { id: userId } });
      console.log('\n  Cleanup complete — test records removed.');
    } catch (cleanupError) {
      console.warn('\n  Cleanup warning:', cleanupError);
    }
    await prisma.$disconnect();
  }

  console.log(`\n${passed}/${passed + failed} checks passed.\n`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error('Verification crashed:', error);
  process.exitCode = 1;
});
