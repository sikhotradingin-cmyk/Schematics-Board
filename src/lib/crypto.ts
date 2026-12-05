/**
 * Server-side cryptographic helpers.
 *
 * Node's built-in `crypto` module is used throughout so no third-party crypto
 * dependency is required. Every helper here is synchronous except where the
 * Node API itself is async, which keeps route handlers readable.
 *
 * This module must never be imported from a client component.
 */

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual
} from 'node:crypto';

const AES_ALGORITHM = 'aes-256-gcm';
const GCM_IV_BYTES = 12;
const GCM_TAG_BYTES = 16;

/** Crockford base32 alphabet: no I, L, O or U to avoid transcription errors. */
export const KEY_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** SHA-256 hex digest of a UTF-8 string. */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** HMAC-SHA256 as a base64url string, used for entitlement tokens. */
export function hmacBase64Url(value: string, secret: string): string {
  return createHmac('sha256', secret).update(value, 'utf8').digest('base64url');
}

/** Random hex string of `bytes` length (default 16 bytes = 32 chars). */
export function randomHex(bytes = 16): string {
  return randomBytes(bytes).toString('hex');
}

/**
 * Random characters from the licence alphabet, generated with a
 * cryptographically secure source (`randomInt` is rejection-sampled).
 */
export function randomAlphaNumeric(length: number): string {
  let output = '';
  for (let i = 0; i < length; i += 1) {
    output += KEY_ALPHABET[randomInt(0, KEY_ALPHABET.length)];
  }
  return output;
}

/** Constant-time string comparison that never throws on length mismatch. */
export function safeCompare(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

/**
 * Normalises a key to its canonical form: uppercase, trimmed, whitespace and
 * separators removed. Used for hashing and checksum validation so that
 * "sb1-7kqd..." and "SB1 7KQD..." resolve to the same record.
 */
export function normaliseLicenseKey(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

/**
 * Human-friendly rendering of a normalised key:
 * `SB17KQD9T2X4M8ZC` becomes `SB1-7KQD-9T2X-4M8Z-C`.
 */
export function formatLicenseKey(normalised: string): string {
  if (normalised.length !== 16) return normalised;
  return [
    normalised.slice(0, 3),
    normalised.slice(3, 7),
    normalised.slice(7, 11),
    normalised.slice(11, 15),
    normalised.slice(15, 16)
  ].join('-');
}

/** Peppered hash stored in the database and used for key lookup. */
export function hashLicenseKey(normalisedKey: string, pepper: string): string {
  return sha256Hex(`${pepper}:${normalisedKey}`);
}

/** Validates that a hex key is 32 bytes, otherwise throws a clear error. */
function assertKeyMaterial(keyHex: string): Buffer {
  const trimmed = keyHex.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    throw new Error(
      'Encryption secret must be a 64-character hex string (32 bytes).'
    );
  }
  return Buffer.from(trimmed, 'hex');
}

/**
 * Encrypts a string with AES-256-GCM. Output format is
 * `base64(iv):base64(tag):base64(ciphertext)`.
 */
export function encryptString(plaintext: string, keyHex: string): string {
  const key = assertKeyMaterial(keyHex);
  const iv = randomBytes(GCM_IV_BYTES);
  const cipher = createCipheriv(AES_ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return [
    iv.toString('base64'),
    tag.toString('base64'),
    ciphertext.toString('base64')
  ].join(':');
}

/** Decrypts a payload produced by `encryptString`. Throws on tampering. */
export function decryptString(payload: string, keyHex: string): string {
  const key = assertKeyMaterial(keyHex);
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Encrypted payload is malformed.');
  }
  const [ivPart, tagPart, dataPart] = parts as [string, string, string];
  const iv = Buffer.from(ivPart, 'base64');
  const tag = Buffer.from(tagPart, 'base64');
  const data = Buffer.from(dataPart, 'base64');

  if (iv.length !== GCM_IV_BYTES || tag.length !== GCM_TAG_BYTES) {
    throw new Error('Encrypted payload has invalid IV or tag length.');
  }

  const decipher = createDecipheriv(AES_ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export interface SignedTokenPayload {
  [key: string]: unknown;
  /** Unix seconds at which the token stops being valid. */
  exp: number;
  /** Unix seconds at which the token was issued. */
  iat: number;
}

function isPayload(value: unknown): value is SignedTokenPayload {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.exp === 'number' && typeof record.iat === 'number';
}

/**
 * Signs a JSON payload as `base64url(json).base64url(hmac)`. Short-lived
 * tokens are used as the desktop app's proof of a successful activation.
 */
export function signToken(
  payload: Record<string, unknown>,
  secret: string,
  ttlSeconds: number
): string {
  const now = Math.floor(Date.now() / 1000);
  const body: SignedTokenPayload = {
    ...payload,
    iat: now,
    exp: now + Math.max(1, Math.floor(ttlSeconds))
  };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const signature = hmacBase64Url(encoded, secret);
  return `${encoded}.${signature}`;
}

/**
 * Verifies a signed token and returns its payload, or null when the token is
 * malformed, tampered with, or expired.
 */
export function verifyToken(
  token: string,
  secret: string
): SignedTokenPayload | null {
  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;

  const encoded = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  if (!encoded || !signature) return null;

  const expected = hmacBase64Url(encoded, secret);
  if (!safeCompare(signature, expected)) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (!isPayload(parsed)) return null;

  const now = Math.floor(Date.now() / 1000);
  if (parsed.exp < now) return null;

  return parsed;
}
