/**
 * Server-only configuration.
 *
 * Importing this module from a client component would attempt to read secrets;
 * `assertServer()` blocks that at runtime and `import 'server-only'` style
 * discipline is documented in the README. Keep all secret access here.
 */

import { getPublicConfig, type PublicConfig } from '@/lib/public-config';

export type PaymentProviderId = 'sandbox' | 'stripe' | 'razorpay' | 'paypal';

export interface ServerConfig {
  public: PublicConfig;
  databaseUrl: string;
  payment: {
    provider: PaymentProviderId;
    publicKey: string;
    secretKey: string;
    webhookSecret: string;
    currency: string;
    /** True when the selected provider has everything it needs to transact. */
    configured: boolean;
  };
  license: {
    hashSecret: string;
    encryptionSecret: string;
    entitlementTokenSecret: string;
    sixMonthDeviceLimit: number;
    lifetimeDeviceLimit: number;
    sixMonthPlanDays: number;
    expiryGraceDays: number;
  };
  healthToken: string;
  isProduction: boolean;
}

const VALID_PROVIDERS: PaymentProviderId[] = [
  'sandbox',
  'stripe',
  'razorpay',
  'paypal'
];

/** Fallback pepper used in development so local smoke tests still run. */
const DEV_HASH_SECRET = 'schematics-board-development-pepper';
/** 32 zero bytes expressed as hex — development only. */
const DEV_ENCRYPTION_SECRET = '0'.repeat(64);
const DEV_TOKEN_SECRET = 'schematics-board-development-entitlement-secret';

function assertServer(): void {
  if (typeof window !== 'undefined') {
    throw new Error(
      'Server configuration was accessed in the browser. Import getPublicConfig() instead.'
    );
  }
}

function intFromEnv(key: string, fallback: number): number {
  const raw = (process.env[key] ?? '').trim();
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function resolveProvider(raw: string): PaymentProviderId {
  const value = raw.toLowerCase().trim() as PaymentProviderId;
  return VALID_PROVIDERS.includes(value) ? value : 'sandbox';
}

let cached: ServerConfig | null = null;

export function getServerConfig(): ServerConfig {
  assertServer();
  if (cached) return cached;

  const isProduction = process.env.NODE_ENV === 'production';
  const provider = resolveProvider(process.env.PAYMENT_PROVIDER ?? 'sandbox');
  const secretKey = (process.env.PAYMENT_SECRET_KEY ?? '').trim();
  const webhookSecret = (process.env.PAYMENT_WEBHOOK_SECRET ?? '').trim();

  const hashSecret =
    (process.env.LICENSE_HASH_SECRET ?? '').trim() ||
    (isProduction ? '' : DEV_HASH_SECRET);

  const encryptionSecret =
    (process.env.LICENSE_ENCRYPTION_SECRET ?? '').trim() ||
    (isProduction ? '' : DEV_ENCRYPTION_SECRET);

  const entitlementTokenSecret =
    (process.env.ENTITLEMENT_TOKEN_SECRET ?? '').trim() ||
    (isProduction ? '' : DEV_TOKEN_SECRET);

  cached = {
    public: getPublicConfig(),
    databaseUrl: (process.env.DATABASE_URL ?? '').trim(),
    payment: {
      provider,
      publicKey: (process.env.PAYMENT_PUBLIC_KEY ?? '').trim(),
      secretKey,
      webhookSecret,
      currency: (process.env.PAYMENT_CURRENCY ?? 'USD').trim().toUpperCase(),
      // The sandbox provider is configured by definition; real providers need
      // both a secret key and a webhook secret before we will transact.
      configured: provider === 'sandbox' || Boolean(secretKey && webhookSecret)
    },
    license: {
      hashSecret,
      encryptionSecret,
      entitlementTokenSecret,
      sixMonthDeviceLimit: intFromEnv('SIX_MONTH_DEVICE_LIMIT', 2),
      lifetimeDeviceLimit: intFromEnv('LIFETIME_DEVICE_LIMIT', 3),
      sixMonthPlanDays: intFromEnv('SIX_MONTH_PLAN_DAYS', 180),
      expiryGraceDays: intFromEnv('EXPIRY_GRACE_DAYS', 3)
    },
    healthToken: (process.env.HEALTH_CHECK_TOKEN ?? '').trim(),
    isProduction
  };

  // Fail loudly in production rather than silently issuing weak licences.
  if (isProduction) {
    const missing: string[] = [];
    if (!cached.license.hashSecret) missing.push('LICENSE_HASH_SECRET');
    if (!cached.license.encryptionSecret) missing.push('LICENSE_ENCRYPTION_SECRET');
    if (!cached.license.entitlementTokenSecret)
      missing.push('ENTITLEMENT_TOKEN_SECRET');
    if (!cached.databaseUrl) missing.push('DATABASE_URL');
    if (missing.length > 0) {
      throw new Error(
        `Missing required production environment variables: ${missing.join(', ')}`
      );
    }
  }

  return cached;
}

export interface ConfigurationCheck {
  name: string;
  ok: boolean;
  detail: string;
  /**
   * Required checks gate readiness. Optional checks (publishing details such
   * as the installer link) are reported for visibility but never turn the
   * service unhealthy — an empty download URL is a legitimate pre-launch state.
   */
  required: boolean;
}

/**
 * Non-throwing readiness report used by `/api/health`. Never includes secret
 * values — only presence flags.
 */
export function inspectConfiguration(): ConfigurationCheck[] {
  const checks: ConfigurationCheck[] = [];

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim();
  checks.push({
    name: 'site_url',
    ok: Boolean(siteUrl),
    detail: siteUrl ? 'Canonical origin configured' : 'NEXT_PUBLIC_SITE_URL is empty',
    required: true
  });

  checks.push({
    name: 'database',
    ok: Boolean((process.env.DATABASE_URL ?? '').trim()),
    detail: (process.env.DATABASE_URL ?? '').trim()
      ? 'DATABASE_URL present'
      : 'DATABASE_URL is empty — purchase and activation routes require it',
    required: true
  });

  const provider = resolveProvider(process.env.PAYMENT_PROVIDER ?? 'sandbox');
  const hasSecret = Boolean((process.env.PAYMENT_SECRET_KEY ?? '').trim());
  const hasWebhook = Boolean((process.env.PAYMENT_WEBHOOK_SECRET ?? '').trim());

  if (provider === 'sandbox') {
    checks.push({
      name: 'payment_gateway',
      ok: true,
      detail: 'Sandbox adapter active — no gateway keys required',
      required: true
    });
  } else {
    checks.push({
      name: 'payment_gateway',
      ok: hasSecret && hasWebhook,
      detail: hasSecret && hasWebhook
        ? `${provider} keys present`
        : `${provider} selected but PAYMENT_SECRET_KEY or PAYMENT_WEBHOOK_SECRET is missing`,
      required: true
    });
  }

  checks.push({
    name: 'license_secrets',
    ok: Boolean(
      (process.env.LICENSE_HASH_SECRET ?? '').trim() &&
        (process.env.LICENSE_ENCRYPTION_SECRET ?? '').trim() &&
        (process.env.ENTITLEMENT_TOKEN_SECRET ?? '').trim()
    ),
    detail: 'Licence hashing, encryption and token secrets',
    required: true
  });

  // Publishing detail, not a readiness requirement: the download page renders
  // a clear pending state until the installer link is supplied.
  const downloadUrl = (process.env.NEXT_PUBLIC_APP_DOWNLOAD_URL ?? '').trim();
  checks.push({
    name: 'download_url',
    ok: Boolean(downloadUrl),
    detail: downloadUrl
      ? 'Application download link configured'
      : 'NEXT_PUBLIC_APP_DOWNLOAD_URL is empty — download page shows a pending state',
    required: false
  });

  return checks;
}
