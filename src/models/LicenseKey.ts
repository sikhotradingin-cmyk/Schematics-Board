/**
 * LicenseKey model module.
 *
 * Owns key issuance, lookup by hash and lifecycle transitions. The plaintext
 * key exists only inside `issueForOrder` and `revealForOrder`, both of which
 * are called from trusted server code.
 */

import { Prisma, type LicenseKey } from '@prisma/client';
import { prisma } from '@/lib/db';
import {
  buildLicenseMaterial,
  generateLicenseKey,
  planFromKey,
  resolveDeviceLimit,
  resolveExpiry,
  shouldMarkExpired,
  validateLicenseKey
} from '@/lib/license';
import { hashLicenseKey, decryptString, formatLicenseKey } from '@/lib/crypto';
import type { LicenseStatus, PlanCode } from '@/types';

export interface IssueInput {
  orderId: string;
  userId?: string | null;
  planCode: PlanCode;
  hashSecret: string;
  encryptionSecret: string;
  sixMonthDeviceLimit: number;
  lifetimeDeviceLimit: number;
  sixMonthPlanDays: number;
}

export interface IssuedLicense {
  license: LicenseKey;
  /** Plaintext key — hand to the delivery layer, never log or persist it. */
  plaintextKey: string;
}

/**
 * Keys are persisted as the normalised 16-character form (no separators) and
 * encrypted that way. Every path that hands a key to a customer must render
 * the grouped display form, so formatting happens in exactly one place.
 */
function revealPlaintext(ciphertext: string, encryptionSecret: string): string {
  return formatLicenseKey(decryptString(ciphertext, encryptionSecret));
}

/**
 * Issues a licence for a paid order. If the order already has a licence the
 * existing record is returned without generating a second key, which makes the
 * webhook path fully idempotent.
 */
export async function issueForOrder(input: IssueInput): Promise<IssuedLicense> {
  const existing = await prisma.licenseKey.findUnique({
    where: { orderId: input.orderId }
  });

  if (existing) {
    return {
      license: existing,
      plaintextKey: revealPlaintext(existing.keyCiphertext, input.encryptionSecret)
    };
  }

  const key = generateLicenseKey(input.planCode);
  const material = buildLicenseMaterial(
    key,
    input.hashSecret,
    input.encryptionSecret
  );
  const issuedAt = new Date();
  const expiry = resolveExpiry(input.planCode, issuedAt, input.sixMonthPlanDays);
  const deviceLimit = resolveDeviceLimit(input.planCode, {
    sixMonthDeviceLimit: input.sixMonthDeviceLimit,
    lifetimeDeviceLimit: input.lifetimeDeviceLimit
  });

  try {
    const license = await prisma.licenseKey.create({
      data: {
        keyHash: material.keyHash,
        keyCiphertext: material.keyCiphertext,
        keyPrefix: material.keyPrefix,
        keyLast4: material.keyLast4,
        planCode: input.planCode,
        status: 'ACTIVE',
        maxActivations: deviceLimit,
        issuedAt,
        expiresAt: expiry.expiresAt,
        orderId: input.orderId,
        userId: input.userId ?? null
      }
    });

    return { license, plaintextKey: key.formatted };
  } catch (error) {
    // A parallel webhook may have inserted the same order's licence first.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      const raced = await prisma.licenseKey.findUnique({
        where: { orderId: input.orderId }
      });
      if (raced) {
        return {
          license: raced,
          plaintextKey: revealPlaintext(raced.keyCiphertext, input.encryptionSecret)
        };
      }
    }
    throw error;
  }
}

/** Fast rejection of malformed keys before touching the database. */
export function prevalidateKey(raw: string): { normalised: string } | null {
  const validation = validateLicenseKey(raw);
  return validation.valid ? { normalised: validation.normalised } : null;
}

export async function findByRawKey(
  raw: string,
  hashSecret: string
): Promise<LicenseKey | null> {
  const validation = validateLicenseKey(raw);
  if (!validation.valid) return null;

  // The tier digit in the key must agree with a real plan.
  if (!planFromKey(validation.normalised)) return null;

  return prisma.licenseKey.findUnique({
    where: { keyHash: hashLicenseKey(validation.normalised, hashSecret) },
    include: { activations: true }
  });
}

/**
 * Marks a licence EXPIRED once the grace window has fully passed. Returns the
 * (possibly updated) status so callers do not need a second read.
 */
export async function refreshExpiryStatus(
  license: LicenseKey,
  graceDays: number
): Promise<LicenseStatus> {
  const status = license.status as LicenseStatus;
  if (status !== 'ACTIVE') return status;

  if (shouldMarkExpired(license.expiresAt, new Date(), graceDays)) {
    await prisma.licenseKey.update({
      where: { id: license.id },
      data: { status: 'EXPIRED' }
    });
    return 'EXPIRED';
  }

  return status;
}

export async function touchVerified(licenseId: string): Promise<void> {
  await prisma.licenseKey.update({
    where: { id: licenseId },
    data: { lastVerifiedAt: new Date() }
  });
}

export async function revoke(
  licenseId: string,
  reason: string
): Promise<LicenseKey> {
  return prisma.licenseKey.update({
    where: { id: licenseId },
    data: {
      status: 'REVOKED',
      revokedAt: new Date(),
      revokeReason: reason
    }
  });
}

export async function suspend(licenseId: string): Promise<LicenseKey> {
  return prisma.licenseKey.update({
    where: { id: licenseId },
    data: { status: 'SUSPENDED' }
  });
}

/**
 * Reveals the key for a paid order exactly as many times as needed. Access is
 * gated by a signed delivery token in the calling route, not here.
 */
export async function revealForOrder(
  orderId: string,
  encryptionSecret: string
): Promise<{ plaintextKey: string; license: LicenseKey } | null> {
  const license = await prisma.licenseKey.findUnique({ where: { orderId } });
  if (!license) return null;

  return {
    plaintextKey: revealPlaintext(license.keyCiphertext, encryptionSecret),
    license
  };
}

/** Support-safe display value, e.g. `SB1-7KQD…4M8Z`. */
export function maskKey(license: Pick<LicenseKey, 'keyPrefix' | 'keyLast4'>): string {
  return `${license.keyPrefix}…${license.keyLast4}`;
}
