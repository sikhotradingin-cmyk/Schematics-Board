/**
 * Shared types used across the site, the licence backend and the desktop
 * client contract.
 */

export type PlanCode = 'SIX_MONTH' | 'LIFETIME';

/**
 * Currencies the billing layer can transact in. Only USD is exposed by default;
 * INR is enabled with an environment flag once the regional gateway is approved.
 */
export type SupportedCurrency = 'USD' | 'INR';

export type OrderStatus =
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED';

export type LicenseStatus = 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | 'EXPIRED';

export type ActivationStatus = 'ACTIVE' | 'RELEASED' | 'BLOCKED';

/** Stable machine-readable error codes returned by every API route. */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'UNSUPPORTED_PLAN'
  | 'RATE_LIMITED'
  | 'PAYMENT_NOT_CONFIGURED'
  | 'PAYMENT_PROVIDER_ERROR'
  | 'INVALID_SIGNATURE'
  | 'ORDER_NOT_FOUND'
  | 'ORDER_NOT_PAID'
  | 'DUPLICATE_WEBHOOK'
  | 'INVALID_LICENSE_KEY'
  | 'LICENSE_NOT_FOUND'
  | 'LICENSE_EXPIRED'
  | 'LICENSE_REVOKED'
  | 'LICENSE_SUSPENDED'
  | 'DEVICE_LIMIT_REACHED'
  | 'DEVICE_BLOCKED'
  | 'DEVICE_MISMATCH'
  | 'INVALID_TOKEN'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'INTERNAL_ERROR';

export type ApiSuccess<T> = { ok: true; data: T };

export type ApiFailure = {
  ok: false;
  error: { code: ApiErrorCode; message: string };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

/** Public-facing description of a subscription plan. */
export interface PlanSummary {
  code: PlanCode;
  /** Marketing name shown on cards. */
  name: string;
  /** Short tagline under the plan name. */
  tagline: string;
  /** Price in whole currency units (USD). */
  price: number;
  /** Price in minor units for gateway calls. */
  priceCents: number;
  currency: 'USD';
  /** Human label for the billing period, e.g. "6 months". */
  periodLabel: string;
  /** Metered validity in days, or null when the plan does not expire. */
  validityDays: number | null;
  /** Devices a single key may bind. */
  deviceLimit: number;
  /** Small note rendered under the price. */
  note: string;
  /** Feature checklist rendered on the card. */
  features: string[];
  /** Marks the recommended card in the UI. */
  highlighted?: boolean;
}

/** Entitlement payload returned after successful activation. */
export interface Entitlement {
  planCode: PlanCode;
  active: boolean;
  /** ISO timestamp, or null for lifetime plans. */
  expiresAt: string | null;
  /** Whole days left, or null for lifetime plans. */
  daysRemaining: number | null;
  deviceLimit: number;
  devicesUsed: number;
  /** Reason code when `active` is false or when a warning applies. */
  reason?: string;
}

/** Result of the activation route. */
export interface ActivationResult extends Entitlement {
  entitlementToken: string;
  deviceId: string;
}

/** Result of the verify route. */
export interface VerifyResult extends Entitlement {
  licenseKeyLast4: string;
}

/** One row reported by the health endpoint. */
export interface HealthCheck {
  name: string;
  ok: boolean;
  detail: string;
  /** Required checks gate readiness; optional ones are informational. */
  required?: boolean;
}

export interface CheckoutResult {
  orderReference: string;
  checkoutUrl: string;
  provider: string;
  /** Amount resolved server-side, echoed for client confirmation copy. */
  amountCents: number;
  currency: SupportedCurrency;
}

export interface OrderSummary {
  reference: string;
  status: OrderStatus;
  planCode: PlanCode;
  amountCents: number;
  currency: string;
  customerEmail: string;
  paidAt: string | null;
  licenseKey: string | null;
  licenseKeyLast4: string | null;
}
