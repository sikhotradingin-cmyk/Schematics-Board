/**
 * POST /api/license/verify
 *
 * Called by the desktop application on launch and periodically. Re-checks the
 * key, plan, expiry, revocation and device binding. When an entitlement token
 * is supplied it must match both the licence hash and the device.
 */

import { getServerConfig } from '@/lib/config';
import { isDatabaseConfigured } from '@/lib/db';
import { fail, internalError, ok, readJson, getClientIp } from '@/lib/http';
import { consume, RATE_LIMITS } from '@/lib/rate-limit';
import { verifyRequestSchema, formatZodError } from '@/lib/validation';
import {
  evaluateLicenseState,
  fingerprintDevice,
  planFromKey,
  resolveDeviceLimit,
  validateLicenseKey,
  verifyEntitlementToken
} from '@/lib/license';
import { findByRawKey, refreshExpiryStatus, touchVerified } from '@/models/LicenseKey';
import {
  countActive,
  findBinding,
  touchActivation
} from '@/models/DeviceActivation';
import type { PlanCode, VerifyResult } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GENERIC_KEY_ERROR = 'That licence key is not valid.';

export async function POST(request: Request): Promise<Response> {
  try {
    if (!isDatabaseConfigured()) {
      return fail(
        'PAYMENT_NOT_CONFIGURED',
        'Verification is unavailable until the licence database is connected.',
        503
      );
    }

    const body = await readJson(request);
    if (!body.ok) {
      return fail('INVALID_JSON', 'The request body must be valid JSON.', 400);
    }

    const parsed = verifyRequestSchema.safeParse(body.value);
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', formatZodError(parsed.error), 422);
    }

    const { licenseKey, deviceId, entitlementToken } = parsed.data;

    const limit = consume(
      `verify:${getClientIp(request)}:${fingerprintDevice(deviceId)}`,
      RATE_LIMITS.verify
    );
    if (!limit.allowed) {
      return fail('RATE_LIMITED', 'Too many verification requests. Slow down.', 429);
    }

    const structural = validateLicenseKey(licenseKey);
    if (!structural.valid || !planFromKey(structural.normalised)) {
      return fail('INVALID_LICENSE_KEY', GENERIC_KEY_ERROR, 422);
    }

    const config = getServerConfig();
    const license = await findByRawKey(licenseKey, config.license.hashSecret);

    if (!license) {
      return fail('INVALID_LICENSE_KEY', GENERIC_KEY_ERROR, 422);
    }

    const planCode = license.planCode as PlanCode;
    const deviceFingerprint = fingerprintDevice(deviceId);

    // If a token was presented it must belong to this licence and device.
    if (entitlementToken) {
      const claims = verifyEntitlementToken(
        entitlementToken,
        config.license.entitlementTokenSecret,
        { licenseKeyHash: license.keyHash, deviceId: deviceFingerprint }
      );
      if (!claims) {
        return fail(
          'INVALID_TOKEN',
          'The stored entitlement token is invalid or has expired. Reactivate to continue.',
          401
        );
      }
    }

    const status = await refreshExpiryStatus(license, config.license.expiryGraceDays);
    const state = evaluateLicenseState({
      status,
      planCode,
      expiresAt: license.expiresAt,
      graceDays: config.license.expiryGraceDays
    });

    const deviceLimit = resolveDeviceLimit(planCode, {
      sixMonthDeviceLimit: config.license.sixMonthDeviceLimit,
      lifetimeDeviceLimit: config.license.lifetimeDeviceLimit
    });

    const devicesUsed = await countActive(license.id);
    const binding = await findBinding(license.id, deviceId);

    if (!binding) {
      return fail(
        'DEVICE_MISMATCH',
        'This device is not activated for the supplied key. Activate the device first.',
        409
      );
    }

    if (binding.status === 'BLOCKED') {
      return fail(
        'DEVICE_BLOCKED',
        'This device is blocked for this licence.',
        403
      );
    }

    await touchActivation(binding.id);
    await touchVerified(license.id);

    const result: VerifyResult = {
      licenseKeyLast4: license.keyLast4,
      planCode,
      active: state.active,
      expiresAt: license.expiresAt ? license.expiresAt.toISOString() : null,
      daysRemaining: state.daysRemaining,
      deviceLimit,
      devicesUsed,
      reason: state.reason
    };

    // Inactive licences return a 200 with `active: false` so the client can
    // read the reason and show a precise renewal message.
    return ok(result);
  } catch (error) {
    return internalError('license-verify', error);
  }
}

export function GET(): Response {
  return fail('METHOD_NOT_ALLOWED', 'Verification requires a POST request.', 405);
}
