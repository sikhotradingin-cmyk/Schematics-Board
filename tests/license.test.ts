/**
 * Licence engine unit tests.
 *
 * Covers the security-critical rules: key format, checksum rejection, plan
 * encoding, expiry maths for both plans, grace handling, device limits and
 * entitlement token binding. No database is required.
 */

import { describe, expect, it, vi } from 'vitest';
import {
  buildLicenseMaterial,
  buildOrderReference,
  computeChecksum,
  createDeliveryToken,
  createEntitlementToken,
  ENTITLEMENT_TOKEN_TTL_SECONDS,
  evaluateLicenseState,
  generateLicenseKey,
  planFromKey,
  readDeliveryToken,
  resolveDeviceLimit,
  resolveExpiry,
  shouldMarkExpired,
  validateLicenseKey,
  verifyEntitlementToken
} from '@/lib/license';
import {
  decryptString,
  encryptString,
  formatLicenseKey,
  normaliseLicenseKey
} from '@/lib/crypto';

const HASH_SECRET = 'test-pepper-value';
const ENC_SECRET = 'f'.repeat(64);
const KEY_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

describe('key structure', () => {
  it('generates a 16-character normalised key with the correct plan tier', () => {
    const six = generateLicenseKey('SIX_MONTH');
    const life = generateLicenseKey('LIFETIME');

    expect(six.normalised).toHaveLength(16);
    expect(life.normalised).toHaveLength(16);
    expect(six.normalised.startsWith('SB1')).toBe(true);
    expect(life.normalised.startsWith('SB2')).toBe(true);
  });

  it('formats the key into five readable groups', () => {
    const { normalised, formatted } = generateLicenseKey('LIFETIME');
    expect(formatted.split('-')).toHaveLength(5);
    expect(formatted.replace(/-/g, '')).toBe(normalised);
  });

  it('produces different keys on each call', () => {
    const keys = new Set(
      Array.from({ length: 200 }, () => generateLicenseKey('SIX_MONTH').normalised)
    );
    expect(keys.size).toBe(200);
  });

  it('encodes the plan so it can be recovered from the key alone', () => {
    expect(planFromKey(generateLicenseKey('SIX_MONTH').normalised)).toBe('SIX_MONTH');
    expect(planFromKey(generateLicenseKey('LIFETIME').normalised)).toBe('LIFETIME');
  });
});

describe('validation', () => {
  it('accepts a freshly generated key in any case or separator style', () => {
    const { normalised, formatted } = generateLicenseKey('SIX_MONTH');
    expect(validateLicenseKey(normalised).valid).toBe(true);
    expect(validateLicenseKey(formatted).valid).toBe(true);
    expect(validateLicenseKey(formatted.toLowerCase()).valid).toBe(true);
    expect(validateLicenseKey(formatted.replace(/-/g, ' ')).valid).toBe(true);
  });

  it('rejects an empty key', () => {
    expect(validateLicenseKey('').reason).toBe('empty');
  });

  it('rejects a key of the wrong length', () => {
    expect(validateLicenseKey('SB1ABC').reason).toBe('length');
  });

  it('rejects characters outside the alphabet', () => {
    expect(validateLicenseKey('SB1ILOU1LOU2ILOU').reason).toBe('alphabet');
  });

  it('rejects an unknown prefix even when the checksum is valid', () => {
    const tail = generateLicenseKey('SIX_MONTH').normalised.slice(3, 15);
    const prefix = `SB9${tail}`;
    const withChecksum = prefix + computeChecksum(prefix);
    expect(validateLicenseKey(withChecksum).reason).toBe('prefix');
  });

  it('rejects a single-character typo via the checksum', () => {
    const { normalised } = generateLicenseKey('LIFETIME');
    const body = normalised.slice(3, 15);
    const original = body[0]!;
    const replacement =
      KEY_ALPHABET[(KEY_ALPHABET.indexOf(original) + 1) % KEY_ALPHABET.length]!;
    const tampered = `SB2${replacement}${body.slice(1)}${normalised.slice(15)}`;

    expect(validateLicenseKey(tampered).reason).toBe('checksum');
  });

  it('rejects a key whose tier digit does not match a plan', () => {
    const prefix = 'SB3' + generateLicenseKey('SIX_MONTH').normalised.slice(3, 15);
    const withChecksum = prefix + computeChecksum(prefix);

    // Even with a valid checksum, an unknown tier digit fails at the prefix
    // check, so an unissuable key never reaches a database lookup.
    const result = validateLicenseKey(withChecksum);
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('prefix');
    expect(planFromKey(withChecksum)).toBeNull();
  });
});

describe('expiry resolution', () => {
  const issued = new Date('2026-01-01T00:00:00.000Z');

  it('gives the six-month plan a 180-day expiry', () => {
    const result = resolveExpiry('SIX_MONTH', issued, 180);
    expect(result.validityDays).toBe(180);
    expect(result.expiresAt?.toISOString()).toBe('2026-06-30T00:00:00.000Z');
  });

  it('honours a custom six-month duration', () => {
    const result = resolveExpiry('SIX_MONTH', issued, 30);
    expect(result.expiresAt?.toISOString()).toBe('2026-01-31T00:00:00.000Z');
  });

  it('never sets an expiry on the lifetime plan', () => {
    const result = resolveExpiry('LIFETIME', issued, 180);
    expect(result.expiresAt).toBeNull();
    expect(result.validityDays).toBeNull();
  });
});

describe('licence state evaluation', () => {
  const now = new Date('2026-03-01T00:00:00.000Z');

  it('treats a lifetime licence as active with no day count', () => {
    const state = evaluateLicenseState({
      status: 'ACTIVE',
      planCode: 'LIFETIME',
      expiresAt: null,
      now
    });
    expect(state.active).toBe(true);
    expect(state.daysRemaining).toBeNull();
  });

  it('counts remaining days for an active six-month licence', () => {
    const state = evaluateLicenseState({
      status: 'ACTIVE',
      planCode: 'SIX_MONTH',
      expiresAt: new Date('2026-03-31T00:00:00.000Z'),
      now
    });
    expect(state.active).toBe(true);
    expect(state.daysRemaining).toBe(30);
  });

  it('allows access inside the grace window but flags it', () => {
    const state = evaluateLicenseState({
      status: 'ACTIVE',
      planCode: 'SIX_MONTH',
      expiresAt: new Date('2026-02-28T00:00:00.000Z'),
      now,
      graceDays: 3
    });
    expect(state.active).toBe(true);
    expect(state.inGrace).toBe(true);
    expect(state.reason).toBe('EXPIRY_GRACE');
  });

  it('refuses access once the grace window has passed', () => {
    const state = evaluateLicenseState({
      status: 'ACTIVE',
      planCode: 'SIX_MONTH',
      expiresAt: new Date('2026-02-20T00:00:00.000Z'),
      now,
      graceDays: 3
    });
    expect(state.active).toBe(false);
    expect(state.reason).toBe('LICENSE_EXPIRED');
  });

  it('refuses revoked and suspended licences regardless of dates', () => {
    expect(
      evaluateLicenseState({ status: 'REVOKED', planCode: 'LIFETIME', expiresAt: null, now })
        .reason
    ).toBe('LICENSE_REVOKED');
    expect(
      evaluateLicenseState({ status: 'SUSPENDED', planCode: 'LIFETIME', expiresAt: null, now })
        .reason
    ).toBe('LICENSE_SUSPENDED');
  });

  it('marks expiry only after the grace window', () => {
    const expiresAt = new Date('2026-02-28T00:00:00.000Z');
    expect(shouldMarkExpired(expiresAt, now, 3)).toBe(false);
    expect(shouldMarkExpired(expiresAt, new Date('2026-03-05T00:00:00.000Z'), 3)).toBe(true);
    expect(shouldMarkExpired(null, now, 3)).toBe(false);
  });
});

describe('device limits', () => {
  const limits = { sixMonthDeviceLimit: 2, lifetimeDeviceLimit: 3 };

  it('applies two devices to the six-month plan and three to lifetime', () => {
    expect(resolveDeviceLimit('SIX_MONTH', limits)).toBe(2);
    expect(resolveDeviceLimit('LIFETIME', limits)).toBe(3);
  });

  it('never returns a limit below one', () => {
    expect(
      resolveDeviceLimit('LIFETIME', {
        sixMonthDeviceLimit: 0,
        lifetimeDeviceLimit: -5
      })
    ).toBe(1);
  });
});

describe('storage material', () => {
  it('hashes for lookup, encrypts for delivery, and masks for support', () => {
    const key = generateLicenseKey('LIFETIME');
    const material = buildLicenseMaterial(key, HASH_SECRET, ENC_SECRET);

    expect(material.keyHash).toMatch(/^[0-9a-f]{64}$/);
    expect(material.keyHash).not.toContain(key.normalised);
    expect(material.keyLast4).toBe(key.normalised.slice(-4));
    expect(material.keyPrefix).toHaveLength(8);

    expect(decryptString(material.keyCiphertext, ENC_SECRET)).toBe(key.normalised);
  });

  it('produces a stable hash for the same key and pepper', () => {
    const key = generateLicenseKey('SIX_MONTH');
    const a = buildLicenseMaterial(key, HASH_SECRET, ENC_SECRET);
    const b = buildLicenseMaterial(key, HASH_SECRET, ENC_SECRET);
    expect(a.keyHash).toBe(b.keyHash);
  });

  it('produces a different hash when the pepper changes', () => {
    const key = generateLicenseKey('SIX_MONTH');
    const a = buildLicenseMaterial(key, HASH_SECRET, ENC_SECRET);
    const b = buildLicenseMaterial(key, 'different-pepper', ENC_SECRET);
    expect(a.keyHash).not.toBe(b.keyHash);
  });

  it('round-trips to the grouped display form customers must see', () => {
    // Regression guard: the ciphertext holds the normalised form, so every
    // reveal path must re-apply grouping. Returning the raw 16 characters
    // would still activate (normalisation strips separators) but shows the
    // customer a key that looks wrong.
    const key = generateLicenseKey('LIFETIME');
    const material = buildLicenseMaterial(key, HASH_SECRET, ENC_SECRET);

    const decrypted = decryptString(material.keyCiphertext, ENC_SECRET);
    expect(decrypted).toBe(key.normalised);

    const displayed = formatLicenseKey(decrypted);
    expect(displayed).toBe(key.formatted);
    expect(displayed.split('-')).toHaveLength(5);
    expect(displayed).toMatch(/^SB2-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]$/);

    // The display form must remain valid input for activation.
    expect(validateLicenseKey(displayed).valid).toBe(true);
  });
});

describe('entitlement tokens', () => {
  const secret = 'entitlement-test-secret';
  const licenseKeyHash = 'a'.repeat(64);
  const deviceId = 'b'.repeat(64);

  it('round-trips claims for the matching licence and device', () => {
    const token = createEntitlementToken(
      { licenseKeyHash, planCode: 'LIFETIME', deviceId, expiresAt: null },
      secret
    );

    const claims = verifyEntitlementToken(token, secret, { licenseKeyHash, deviceId });
    expect(claims).not.toBeNull();
    expect(claims?.planCode).toBe('LIFETIME');
    expect(claims!.exp).toBeGreaterThan(claims!.iat);
  });

  it('rejects a token issued for a different device', () => {
    const token = createEntitlementToken(
      { licenseKeyHash, planCode: 'SIX_MONTH', deviceId, expiresAt: null },
      secret
    );
    expect(
      verifyEntitlementToken(token, secret, {
        licenseKeyHash,
        deviceId: 'c'.repeat(64)
      })
    ).toBeNull();
  });

  it('rejects a token issued for a different licence', () => {
    const token = createEntitlementToken(
      { licenseKeyHash, planCode: 'SIX_MONTH', deviceId, expiresAt: null },
      secret
    );
    expect(
      verifyEntitlementToken(token, secret, {
        licenseKeyHash: 'd'.repeat(64),
        deviceId
      })
    ).toBeNull();
  });

  it('rejects a token signed with the wrong secret', () => {
    const token = createEntitlementToken(
      { licenseKeyHash, planCode: 'SIX_MONTH', deviceId, expiresAt: null },
      secret
    );
    expect(
      verifyEntitlementToken(token, 'wrong-secret', { licenseKeyHash, deviceId })
    ).toBeNull();
  });

  it('rejects a token once its lifetime has elapsed', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-04-01T00:00:00.000Z'));

      const token = createEntitlementToken(
        { licenseKeyHash, planCode: 'SIX_MONTH', deviceId, expiresAt: null },
        secret,
        60
      );

      // Valid immediately after issue.
      expect(
        verifyEntitlementToken(token, secret, { licenseKeyHash, deviceId })
      ).not.toBeNull();

      // Invalid once the TTL has passed.
      vi.setSystemTime(new Date('2026-04-01T00:01:30.000Z'));
      expect(
        verifyEntitlementToken(token, secret, { licenseKeyHash, deviceId })
      ).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('never issues an already-expired token, even with a negative TTL', () => {
    const token = createEntitlementToken(
      { licenseKeyHash, planCode: 'SIX_MONTH', deviceId, expiresAt: null },
      secret,
      -10
    );
    // The TTL is clamped to one second, so the token is briefly usable rather
    // than dead on arrival.
    expect(
      verifyEntitlementToken(token, secret, { licenseKeyHash, deviceId })
    ).not.toBeNull();
  });

  it('defaults to a long-lived token', () => {
    const token = createEntitlementToken(
      { licenseKeyHash, planCode: 'LIFETIME', deviceId, expiresAt: null },
      secret
    );
    const claims = verifyEntitlementToken(token, secret, { licenseKeyHash, deviceId });
    expect(claims!.exp - claims!.iat).toBe(ENTITLEMENT_TOKEN_TTL_SECONDS);
  });
});

describe('delivery tokens', () => {
  const secret = 'delivery-test-secret';

  it('round-trips the order id', () => {
    const token = createDeliveryToken('order_123', secret);
    expect(readDeliveryToken(token, secret)).toBe('order_123');
  });

  it('rejects a tampered token', () => {
    const token = createDeliveryToken('order_123', secret);
    expect(readDeliveryToken(`${token}x`, secret)).toBeNull();
    expect(readDeliveryToken(token, 'other-secret')).toBeNull();
  });
});

describe('order references', () => {
  it('pads to six digits with the year', () => {
    expect(buildOrderReference(1, 2026)).toBe('SB-2026-000001');
    expect(buildOrderReference(123456, 2026)).toBe('SB-2026-123456');
  });
});

describe('AES-256-GCM encryption', () => {
  it('round-trips a value', () => {
    const payload = encryptString('SB1-ABCD-EFGH-JKMN-P', ENC_SECRET);
    expect(payload.split(':')).toHaveLength(3);
    expect(decryptString(payload, ENC_SECRET)).toBe('SB1-ABCD-EFGH-JKMN-P');
  });

  it('fails on a tampered ciphertext', () => {
    const payload = encryptString('secret-value', ENC_SECRET);
    const parts = payload.split(':');
    const tampered = [parts[0], parts[1], `${parts[2]!.slice(0, -4)}AAAA`].join(':');
    expect(() => decryptString(tampered, ENC_SECRET)).toThrow();
  });

  it('requires a 32-byte key', () => {
    expect(() => encryptString('x', 'short')).toThrow(/64-character hex/i);
  });
});

describe('key normalisation and formatting', () => {
  it('strips separators and upper-cases', () => {
    expect(normaliseLicenseKey(' sb1-abcd-efgh-jkmn ')).toBe('SB1ABCDEFGHJKMN');
  });

  it('leaves non-16-character input untouched when formatting', () => {
    expect(formatLicenseKey('SHORT')).toBe('SHORT');
  });
});
