/**
 * Licence engine.
 *
 * Pure, testable policy code: key generation, checksum validation, storage
 * material creation, expiry maths, device limits and entitlement tokens.
 *
 * Nothing here touches the database or reads `process.env` directly; callers
 * pass configuration in. That keeps the rules unit-testable and makes it
 * obvious where secrets enter the system.
 */

import {
  KEY_ALPHABET,
  encryptString,
  formatLicenseKey,
  hashLicenseKey,
  hmacBase64Url,
  normaliseLicenseKey,
  randomAlphaNumeric,
  sha256Hex,
  signToken,
  verifyToken
} from '@/lib/crypto';
import type { LicenseStatus, PlanCode } from '@/types';

/** Plan → embedded tier digit in the key. */
export const PLAN_TIER: Record<PlanCode, string> = {
  SIX_MONTH: '1',
  LIFETIME: '2'
};

/** Plan → device limit resolved from environment overrides. */
export interface DeviceLimits {
  sixMonthDeviceLimit: number;
  lifetimeDeviceLimit: number;
}

export interface GeneratedKey {
  /** Canonical 16-character form, no separators. */
  normalised: string;
  /** Display form, e.g. `SB1-7KQD-9T2X-4M8Z-C`. */
  formatted: string;
}

/**
 * Checksum over the first 15 characters. Each character contributes its
 * alphabet index; the result is reduced modulo the alphabet size. This
 * catches transposition and single-character typos offline.
 */
export function computeChecksum(prefix15: string): string {
  let sum = 0;
  for (const char of prefix15) {
    const index = KEY_ALPHABET.indexOf(char);
    // Unknown characters must never validate.
    if (index === -1) return '0';
    sum = (sum + index) % KEY_ALPHABET.length;
  }
  return KEY_ALPHABET[sum] as string;
}

/** Generates a fresh licence key for a plan. */
export function generateLicenseKey(planCode: PlanCode): GeneratedKey {
  const body = randomAlphaNumeric(12);
  const prefix = `SB${PLAN_TIER[planCode]}${body}`;

  if (prefix.length !== 15) {
    // Defensive: a logic error here would silently weaken every key.
    throw new Error('Licence key body must produce a 15-character prefix.');
  }

  const normalised = `${prefix}${computeChecksum(prefix)}`;
  return { normalised, formatted: formatLicenseKey(normalised) };
}

export interface KeyValidation {
  valid: boolean;
  normalised: string;
  reason?: 'empty' | 'length' | 'alphabet' | 'prefix' | 'checksum';
}

/**
 * Offline structural validation: length, alphabet, expected prefixes and
 * checksum. Runs before any database access so malformed input costs nothing.
 */
export function validateLicenseKey(raw: string): KeyValidation {
  const normalised = normaliseLicenseKey(raw ?? '');

  if (!normalised) {
    return { valid: false, normalised, reason: 'empty' };
  }
  if (normalised.length !== 16) {
    return { valid: false, normalised, reason: 'length' };
  }
  for (const char of normalised) {
    if (KEY_ALPHABET.indexOf(char) === -1) {
      return { valid: false, normalised, reason: 'alphabet' };
    }
  }
  if (!normalised.startsWith('SB1') && !normalised.startsWith('SB2')) {
    return { valid: false, normalised, reason: 'prefix' };
  }

  const prefix = normalised.slice(0, 15);
  const checksum = normalised.slice(15);
  if (computeChecksum(prefix) !== checksum) {
    return { valid: false, normalised, reason: 'checksum' };
  }

  return { valid: true, normalised };
}

/** Derives the plan implied by the tier digit of a validated key. */
export function planFromKey(normalised: string): PlanCode | null {
  if (normalised[2] === PLAN_TIER.SIX_MONTH) return 'SIX_MONTH';
  if (normalised[2] === PLAN_TIER.LIFETIME) return 'LIFETIME';
  return null;
}

export interface LicenseRecordMaterial {
  keyHash: string;
  keyCiphertext: string;
  keyPrefix: string;
  keyLast4: string;
}

/**
 * Builds the four persisted representations of a key. The plaintext is
 * encrypted for one-time delivery and hashed for lookup; only the prefix and
 * last four characters remain readable for support purposes.
 */
export function buildLicenseMaterial(
  key: GeneratedKey,
  hashSecret: string,
  encryptionSecret: string
): LicenseRecordMaterial {
  return {
    keyHash: hashLicenseKey(key.normalised, hashSecret),
    keyCiphertext: encryptString(key.normalised, encryptionSecret),
    keyPrefix: key.formatted.slice(0, 8),
    keyLast4: key.normalised.slice(-4)
  };
}

/** Resolves the device limit for a plan. */
export function resolveDeviceLimit(
  planCode: PlanCode,
  limits: DeviceLimits
): number {
  const raw =
    planCode === 'LIFETIME'
      ? limits.lifetimeDeviceLimit
      : limits.sixMonthDeviceLimit;
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 1;
}

export interface ExpiryResolution {
  /** Null means the licence does not expire. */
  expiresAt: Date | null;
  validityDays: number | null;
}

/**
 * Computes expiry for a plan. Lifetime plans always return null so that no
 * code path can accidentally set an end date on them.
 */
export function resolveExpiry(
  planCode: PlanCode,
  issuedAt: Date,
  sixMonthPlanDays: number
): ExpiryResolution {
  if (planCode === 'LIFETIME') {
    return { expiresAt: null, validityDays: null };
  }
  const days =
    Number.isFinite(sixMonthPlanDays) && sixMonthPlanDays > 0
      ? Math.floor(sixMonthPlanDays)
      : 180;
  const expiresAt = new Date(issuedAt.getTime() + days * 24 * 60 * 60 * 1000);
  return { expiresAt, validityDays: days };
}

export interface LicenseStateInput {
  status: LicenseStatus;
  planCode: PlanCode;
  expiresAt: Date | null;
  now?: Date;
  graceDays?: number;
}

export interface LicenseState {
  /** True when the licence unlocks the application. */
  active: boolean;
  /** Machine-readable reason when inactive, or a warning when active. */
  reason?:
    | 'LICENSE_REVOKED'
    | 'LICENSE_SUSPENDED'
    | 'LICENSE_EXPIRED'
    | 'EXPIRY_GRACE';
  /** Whole days remaining, or null when the licence does not expire. */
  daysRemaining: number | null;
  /** True when the licence is past expiry but still inside the grace window. */
  inGrace: boolean;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Evaluates entitlement from persisted state. Grace days let the desktop app
 * still open briefly after expiry so it can prompt for renewal, but the
 * response is explicitly flagged so the UI can warn the user.
 */
export function evaluateLicenseState(input: LicenseStateInput): LicenseState {
  const now = input.now ?? new Date();
  const graceDays = Math.max(0, input.graceDays ?? 0);

  if (input.status === 'REVOKED') {
    return { active: false, reason: 'LICENSE_REVOKED', daysRemaining: 0, inGrace: false };
  }
  if (input.status === 'SUSPENDED') {
    return { active: false, reason: 'LICENSE_SUSPENDED', daysRemaining: 0, inGrace: false };
  }
  if (input.status === 'EXPIRED') {
    return { active: false, reason: 'LICENSE_EXPIRED', daysRemaining: 0, inGrace: false };
  }

  if (input.expiresAt === null) {
    return { active: true, daysRemaining: null, inGrace: false };
  }

  const remainingMs = input.expiresAt.getTime() - now.getTime();
  if (remainingMs > 0) {
    return {
      active: true,
      daysRemaining: Math.max(1, Math.ceil(remainingMs / MS_PER_DAY)),
      inGrace: false
    };
  }

  const overdueMs = Math.abs(remainingMs);
  if (graceDays > 0 && overdueMs <= graceDays * MS_PER_DAY) {
    return {
      active: true,
      reason: 'EXPIRY_GRACE',
      daysRemaining: 0,
      inGrace: true
    };
  }

  return { active: false, reason: 'LICENSE_EXPIRED', daysRemaining: 0, inGrace: false };
}

/** True when a record is past expiry and should be marked EXPIRED in storage. */
export function shouldMarkExpired(
  expiresAt: Date | null,
  now: Date,
  graceDays: number
): boolean {
  if (!expiresAt) return false;
  const overdueMs = now.getTime() - expiresAt.getTime();
  return overdueMs > Math.max(0, graceDays) * MS_PER_DAY;
}

/** Stable, non-reversible device fingerprint used for activation records. */
export function fingerprintDevice(deviceId: string): string {
  return sha256Hex(`device:${deviceId.trim().toLowerCase()}`);
}

/** Stable, non-reversible IP fingerprint for abuse review. */
export function fingerprintIp(ip: string): string {
  return sha256Hex(`ip:${ip.trim()}`);
}

export interface EntitlementTokenInput {
  licenseKeyHash: string;
  planCode: PlanCode;
  deviceId: string;
  expiresAt: Date | null;
}

export interface EntitlementTokenClaims {
  licenseKeyHash: string;
  planCode: PlanCode;
  deviceId: string;
  exp: number;
  iat: number;
}

/** Default token lifetime: long enough for a work session, short enough to matter. */
export const ENTITLEMENT_TOKEN_TTL_SECONDS = 60 * 60 * 12;

/**
 * Issues the proof-of-activation token. It embeds the licence hash rather than
 * the key itself, so intercepting the token does not leak the key.
 */
export function createEntitlementToken(
  input: EntitlementTokenInput,
  secret: string,
  ttlSeconds = ENTITLEMENT_TOKEN_TTL_SECONDS
): string {
  return signToken(
    {
      licenseKeyHash: input.licenseKeyHash,
      planCode: input.planCode,
      deviceId: input.deviceId,
      licenseExpiresAt: input.expiresAt ? input.expiresAt.toISOString() : null
    },
    secret,
    ttlSeconds
  );
}

/**
 * Verifies a token and checks that it was issued for the same licence hash
 * and device. Returns null on any mismatch.
 */
export function verifyEntitlementToken(
  token: string,
  secret: string,
  expected: { licenseKeyHash: string; deviceId: string }
): EntitlementTokenClaims | null {
  const payload = verifyToken(token, secret);
  if (!payload) return null;

  const licenseKeyHash = payload['licenseKeyHash'];
  const deviceId = payload['deviceId'];
  const planCode = payload['planCode'];

  if (typeof licenseKeyHash !== 'string' || licenseKeyHash !== expected.licenseKeyHash) {
    return null;
  }
  if (typeof deviceId !== 'string' || deviceId !== expected.deviceId) {
    return null;
  }
  if (planCode !== 'SIX_MONTH' && planCode !== 'LIFETIME') {
    return null;
  }

  return {
    licenseKeyHash,
    deviceId,
    planCode,
    exp: payload.exp,
    iat: payload.iat
  };
}

/** Builds a signed, opaque delivery token for the checkout success URL. */
export function createDeliveryToken(orderId: string, secret: string): string {
  return signToken({ orderId }, secret, 60 * 60 * 24);
}

/** Extracts the order id from a delivery token, or null when invalid. */
export function readDeliveryToken(token: string, secret: string): string | null {
  const payload = verifyToken(token, secret);
  const orderId = payload?.['orderId'];
  return typeof orderId === 'string' ? orderId : null;
}

/** Deterministic order reference, e.g. `SB-2026-000123`. */
export function buildOrderReference(sequence: number, year: number): string {
  const padded = String(Math.max(1, Math.floor(sequence))).padStart(6, '0');
  return `SB-${year}-${padded}`;
}

/** HMAC helper re-exported so gateway adapters share one signing primitive. */
export function signWebhookPayload(payload: string, secret: string): string {
  return hmacBase64Url(payload, secret);
}
