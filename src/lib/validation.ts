/**
 * Request and response validation schemas.
 *
 * Every API route parses its input through one of these so handlers only ever
 * deal with trusted, typed data.
 */

import { z } from 'zod';

/** Rejects disposable-looking input early: trimmed, sane length, valid email. */
export const emailSchema = z
  .string()
  .trim()
  .min(5, 'Enter a valid email address.')
  .max(254, 'Email address is too long.')
  .email('Enter a valid email address.');

export const planCodeSchema = z.enum(['SIX_MONTH', 'LIFETIME']);

/**
 * Currency is a preference only. The server re-resolves both the currency and
 * the amount from the price table, so this value can never influence the total.
 */
export const currencySchema = z.enum(['USD', 'INR']);

export const checkoutRequestSchema = z.object({
  planCode: planCodeSchema,
  email: emailSchema,
  name: z.string().trim().max(120, 'Name is too long.').optional(),
  currency: currencySchema.optional(),
  /** Where the gateway should send the customer after payment. */
  successPath: z
    .string()
    .trim()
    .max(120)
    .regex(/^\/[A-Za-z0-9\-/]*$/, 'Invalid return path.')
    .optional(),
  cancelPath: z
    .string()
    .trim()
    .max(120)
    .regex(/^\/[A-Za-z0-9\-/]*$/, 'Invalid return path.')
    .optional()
});

export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;

const deviceIdSchema = z
  .string()
  .trim()
  .min(8, 'Device identifier is too short.')
  .max(200, 'Device identifier is too long.')
  .regex(
    /^[A-Za-z0-9._:-]+$/,
    'Device identifier may only contain letters, digits, dot, underscore, colon and hyphen.'
  );

export const activateRequestSchema = z.object({
  licenseKey: z.string().trim().min(16, 'Enter your full licence key.').max(64),
  deviceId: deviceIdSchema,
  deviceLabel: z.string().trim().max(80).optional(),
  platform: z.string().trim().max(40).optional()
});

export type ActivateRequest = z.infer<typeof activateRequestSchema>;

export const verifyRequestSchema = z.object({
  licenseKey: z.string().trim().min(16, 'Enter your full licence key.').max(64),
  deviceId: deviceIdSchema,
  entitlementToken: z.string().trim().max(2048).optional()
});

export type VerifyRequest = z.infer<typeof verifyRequestSchema>;

/** Normalised shape emitted by every gateway adapter. */
export const webhookEventSchema = z.object({
  transactionId: z.string().trim().min(1).max(200),
  orderReference: z.string().trim().min(1).max(120),
  status: z.enum(['paid', 'failed', 'refunded', 'pending']),
  amountCents: z.number().int().nonnegative(),
  currency: z.string().trim().min(3).max(8),
  customerEmail: emailSchema.optional(),
  raw: z.unknown().optional()
});

export type WebhookEventInput = z.infer<typeof webhookEventSchema>;

/** Formats a zod error into a single human-readable sentence. */
export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return 'The request could not be validated.';
  const path = first.path.join('.');
  return path ? `${path}: ${first.message}` : first.message;
}
