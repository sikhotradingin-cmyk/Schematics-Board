/**
 * Sandbox end-to-end smoke test.
 *
 * Exercises the real backend path without a browser:
 *   pending order -> verified settlement -> licence issuance -> key reveal ->
 *   device activation x2 -> device limit rejection -> verification.
 *
 * Requirements:
 *   - DATABASE_URL reachable (docker compose up -d && npm run db:push)
 *   - PAYMENT_PROVIDER=sandbox
 *
 * Run with: npm run sandbox:smoke
 * The script cleans up every record it creates.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Minimal .env loader so the script works without extra dependencies. */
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
    // No .env file: rely on the ambient environment.
  }
}

loadEnv();

const checks: { name: string; ok: boolean; detail?: string }[] = [];

function record(name: string, ok: boolean, detail?: string): void {
  checks.push({ name, ok, detail });
  const mark = ok ? 'PASS' : 'FAIL';
  console.log(`  [${mark}] ${name}${detail ? ` — ${detail}` : ''}`);
}

async function main(): Promise<void> {
  console.log('\nSchematics Board — sandbox smoke test\n');

  if ((process.env.PAYMENT_PROVIDER ?? 'sandbox') !== 'sandbox') {
    console.error(
      'This script only runs with PAYMENT_PROVIDER=sandbox. Current value: ' +
        process.env.PAYMENT_PROVIDER
    );
    process.exitCode = 1;
    return;
  }

  if (!(process.env.DATABASE_URL ?? '').trim()) {
    console.error('DATABASE_URL is not set. Start Postgres and run npm run db:push.');
    process.exitCode = 1;
    return;
  }

  // Imported lazily so the env is loaded before modules read it.
  const { prisma } = await import('../src/lib/db');
  const { createPending, findById } = await import('../src/models/Order');
  const { revealForOrder } = await import('../src/models/LicenseKey');
  const { bindDevice, countActive } = await import('../src/models/DeviceActivation');
  const { settlePaymentEvent } = await import('../src/lib/settlement');
  const { getServerConfig } = await import('../src/lib/config');
  const { findOrCreateByEmail } = await import('../src/models/User');
  const { getPlan } = await import('../src/data/plans');
  const { validateLicenseKey, resolveDeviceLimit } = await import('../src/lib/license');

  const config = getServerConfig();
  const plan = getPlan('SIX_MONTH');
  const email = `smoke+${Date.now()}@schematicsboard.test`;

  let orderId: string | null = null;
  let userId: string | null = null;

  try {
    // 1. Connectivity
    await prisma.$queryRaw`SELECT 1`;
    record('database connection', true);

    // 2. Customer + pending order
    const user = await findOrCreateByEmail({ email, fullName: 'Smoke Test' });
    userId = user.id;
    record('user upsert', Boolean(user.id), user.id);

    const { order } = await createPending(
      {
        planCode: plan.code,
        amountCents: plan.priceCents,
        currency: plan.currency,
        customerEmail: email,
        customerName: 'Smoke Test',
        provider: 'sandbox'
      },
      { userId: user.id, deliveryTokenSecret: config.license.entitlementTokenSecret }
    );
    orderId = order.id;
    record('pending order created', order.status === 'PENDING', order.reference);

    // 3. Settlement (the exact path a verified webhook uses)
    const first = await settlePaymentEvent({
      transactionId: `smoke_${order.reference}`,
      orderReference: order.reference,
      status: 'paid',
      amountCents: plan.priceCents,
      currency: plan.currency
    });
    record('settlement issued licence', first.kind === 'issued', first.kind);

    // 4. Idempotency: replaying the same transaction must not double-issue
    const replay = await settlePaymentEvent({
      transactionId: `smoke_${order.reference}`,
      orderReference: order.reference,
      status: 'paid',
      amountCents: plan.priceCents,
      currency: plan.currency
    });
    record('replayed webhook is idempotent', replay.kind === 'duplicate', replay.kind);

    // 5. Order state + key reveal
    const paidOrder = await findById(order.id);
    record('order marked paid', paidOrder?.status === 'PAID', paidOrder?.status);

    const revealed = await revealForOrder(order.id, config.license.encryptionSecret);
    if (!revealed) throw new Error('Licence could not be revealed for the paid order.');

    const structural = validateLicenseKey(revealed.plaintextKey);
    record('licence key is structurally valid', structural.valid);
    record(
      'licence bound to the 6-month plan',
      revealed.license.planCode === 'SIX_MONTH'
    );
    record(
      'six-month licence has an expiry',
      revealed.license.expiresAt !== null,
      revealed.license.expiresAt?.toISOString()
    );

    // 6. Device activation up to the plan limit
    const limit = resolveDeviceLimit(plan.code, {
      sixMonthDeviceLimit: config.license.sixMonthDeviceLimit,
      lifetimeDeviceLimit: config.license.lifetimeDeviceLimit
    });

    const deviceA = await bindDevice(
      { licenseId: revealed.license.id, deviceId: 'smoke-device-aaa-0001', deviceLabel: 'Bench A' },
      limit
    );
    record('first device activated', deviceA.outcome === 'created', deviceA.outcome);

    const replayDeviceA = await bindDevice(
      { licenseId: revealed.license.id, deviceId: 'smoke-device-aaa-0001' },
      limit
    );
    record('same device re-activation reuses the slot', replayDeviceA.outcome === 'reused');

    if (limit >= 2) {
      const deviceB = await bindDevice(
        { licenseId: revealed.license.id, deviceId: 'smoke-device-bbb-0002', deviceLabel: 'Bench B' },
        limit
      );
      record('second device activated', deviceB.outcome === 'created', deviceB.outcome);
    }

    // 7. Exceeding the limit must be refused
    for (let extra = 3; extra <= limit + 1; extra += 1) {
      await bindDevice(
        {
          licenseId: revealed.license.id,
          deviceId: `smoke-device-extra-${extra}`,
          deviceLabel: `Extra ${extra}`
        },
        limit
      );
    }
    const overflow = await bindDevice(
      { licenseId: revealed.license.id, deviceId: 'smoke-device-over-limit' },
      limit
    );
    record(
      'device limit is enforced',
      overflow.outcome === 'limit_reached',
      overflow.outcome === 'limit_reached' ? `${limit} devices` : overflow.outcome
    );

    const active = await countActive(revealed.license.id);
    record('active device count matches the limit', active === limit, `${active}/${limit}`);

    // 8. Malformed keys never reach a lookup
    const badKey = revealed.plaintextKey.slice(0, -1) + 'Z';
    record('tampered key fails validation', !validateLicenseKey(badKey).valid);
  } catch (error) {
    record('smoke run completed', false, error instanceof Error ? error.message : String(error));
  } finally {
    // Cleanup: cascade deletes activations and the licence with the order.
    try {
      if (orderId) await prisma.order.delete({ where: { id: orderId } });
      if (userId) await prisma.user.delete({ where: { id: userId } });
      console.log('\n  Cleanup complete — test records removed.');
    } catch (cleanupError) {
      console.warn(
        '\n  Cleanup warning:',
        cleanupError instanceof Error ? cleanupError.message : cleanupError
      );
    }
    await prisma.$disconnect();
  }

  const failed = checks.filter((check) => !check.ok);
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed.\n`);
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error('Smoke test crashed:', error);
  process.exitCode = 1;
});
