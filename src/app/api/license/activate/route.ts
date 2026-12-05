/**
 * POST /api/license/activate
 *
 * Called by the desktop application when the user pastes a licence key.
 *
 * Order of checks (cheapest first):
 *   1. Rate limit per IP and per device.
 *   2. Structural key validation + checksum (offline, no database).
 *   3. Hash lookup.
 *   4. Plan / status / expiry evaluation.
 *   5. Device binding inside a transaction (enforces the plan device limit).
 *   6. Sign a short-lived entitlement token and return the entitlement.
 */

import { getServerConfig } from '@/lib/config';
import { prisma, isDatabaseConfigured } from '@/lib/db';
import { fail, internalError, ok, readJson, getClientIp } from '@/lib/http';
import { consume, RATE_LIMITS } from '@/lib/rate-limit';
import { activateRequestSchema, formatZodError } from '@/lib/validation';
import {
  createEntitlementToken,
  evaluateLicenseState,
  fingerprintDevice,
  planFromKey,
  resolveDeviceLimit,
  validateLicenseKey
} from '@/lib/license';
import { findByRawKey, refreshExpiryStatus, touchVerified } from '@/models/LicenseKey';
import { bindDevice, findBinding, touchActivation } from '@/models/DeviceActivation';
import type { ActivationResult, PlanCode } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GENERIC_KEY_ERROR =
  'That licence key is not valid. Check the characters and try again.';

export async function POST(request: Request): Promise<Response> {
  try {
    const ip = getClientIp(request);

    if (!isDatabaseConfigured()) {
      return fail(
        'PAYMENT_NOT_CONFIGURED',
        'Activation is unavailable until the licence database is connected.',
        503
      );
    }

    const body = await readJson(request);
    if (!body.ok) {
      return fail('INVALID_JSON', 'The request body must be valid JSON.', 400);
    }

    const parsed = activateRequestSchema.safeParse(body.value);
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', formatZodError(parsed.error), 422);
    }

    const { licenseKey, deviceId, deviceLabel, platform } = parsed.data;

    const ipLimit = consume(`activate:ip:${ip}`, RATE_LIMITS.activate);
    if (!ipLimit.allowed) {
      return fail(
        'RATE_LIMITED',
        'Too many activation attempts. Please wait a few minutes and try again.',
        429
      );
    }

    const deviceLimitCheck = consume(
      `activate:device:${fingerprintDevice(deviceId)}`,
      RATE_LIMITS.activate
    );
    if (!deviceLimitCheck.allowed) {
      return fail(
        'RATE_LIMITED',
        'Too many activation attempts from this device. Please wait and retry.',
        429
      );
    }

    // Offline structural validation before touching the database.
    const structural = validateLicenseKey(licenseKey);
    if (!structural.valid || !planFromKey(structural.normalised)) {
      return fail('INVALID_LICENSE_KEY', GENERIC_KEY_ERROR, 422);
    }

    const config = getServerConfig();
    const license = await findByRawKey(
      licenseKey,
      config.license.hashSecret
    );

    if (!license) {
      return fail('INVALID_LICENSE_KEY', GENERIC_KEY_ERROR, 422);
    }

    const planCode = license.planCode as PlanCode;

    const status = await refreshExpiryStatus(license, config.license.expiryGraceDays);
    const state = evaluateLicenseState({
      status,
      planCode,
      expiresAt: license.expiresAt,
      graceDays: config.license.expiryGraceDays
    });

    if (!state.active) {
      switch (state.reason) {
        case 'LICENSE_REVOKED':
          return fail(
            'LICENSE_REVOKED',
            'This licence has been cancelled. Contact support with your order reference.',
            403
          );
        case 'LICENSE_SUSPENDED':
          return fail(
            'LICENSE_SUSPENDED',
            'This licence is temporarily suspended. Contact support to resolve it.',
            403
          );
        case 'LICENSE_EXPIRED':
        default:
          return fail(
            'LICENSE_EXPIRED',
            'This licence has expired. Purchase a new plan to continue using the workspace.',
            403
          );
      }
    }

    const deviceLimit = resolveDeviceLimit(planCode, {
      sixMonthDeviceLimit: config.license.sixMonthDeviceLimit,
      lifetimeDeviceLimit: config.license.lifetimeDeviceLimit
    });

    // Existing binding? Reuse it and refresh activity rather than counting it.
    const existing = await findBinding(license.id, deviceId);

    let devicesUsed: number;
    if (existing && existing.status === 'BLOCKED') {
      return fail(
        'DEVICE_BLOCKED',
        'This device is blocked for this licence. Contact support for assistance.',
        403
      );
    }

    const binding = await bindDevice(
      {
        licenseId: license.id,
        userId: license.userId,
        deviceId,
        deviceLabel,
        platform,
        ip
      },
      deviceLimit
    );

    if (binding.outcome === 'blocked') {
      return fail(
        'DEVICE_BLOCKED',
        'This device is blocked for this licence. Contact support for assistance.',
        403
      );
    }

    if (binding.outcome === 'limit_reached') {
      return fail(
        'DEVICE_LIMIT_REACHED',
        `This licence is already active on ${binding.devicesUsed} of ${binding.deviceLimit} devices. Release a device from another machine or contact support.`,
        409
      );
    }

    devicesUsed = await prisma.deviceActivation.count({
      where: { licenseId: license.id, status: 'ACTIVE' }
    });

    if (existing) {
      await touchActivation(existing.id);
    }
    await touchVerified(license.id);

    const entitlementToken = createEntitlementToken(
      {
        licenseKeyHash: license.keyHash,
        planCode,
        deviceId: fingerprintDevice(deviceId),
        expiresAt: license.expiresAt
      },
      config.license.entitlementTokenSecret
    );

    const result: ActivationResult = {
      entitlementToken,
      deviceId,
      planCode,
      active: true,
      expiresAt: license.expiresAt ? license.expiresAt.toISOString() : null,
      daysRemaining: state.daysRemaining,
      deviceLimit,
      devicesUsed,
      reason: state.reason ?? undefined
    };

    return ok(result);
  } catch (error) {
    return internalError('license-activate', error);
  }
}

export function GET(): Response {
  return fail('METHOD_NOT_ALLOWED', 'Activation requires a POST request.', 405);
}
