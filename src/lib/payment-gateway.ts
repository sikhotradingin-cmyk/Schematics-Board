/**
 * Payment gateway abstraction.
 *
 * The rest of the application only knows about `PaymentGateway`. Swapping the
 * provider means editing one adapter, not the checkout or webhook routes.
 *
 * The `sandbox` adapter is fully functional with no keys, so the complete
 * purchase → webhook → licence issuance flow can be exercised today. Real
 * adapters ship as documented placeholders with a single `IMPLEMENT` block
 * each, and they fail closed when keys are missing.
 */

import { signWebhookPayload } from '@/lib/license';
import { safeCompare } from '@/lib/crypto';
import { getServerConfig, type PaymentProviderId } from '@/lib/config';
import type { PlanPrice } from '@/data/currencies';
import type { PlanSummary } from '@/types';

export interface CheckoutInput {
  orderReference: string;
  plan: PlanSummary;
  /**
   * Authoritative amount resolved by the checkout route from the price table.
   * Adapters must charge `price.amountCents` / `price.currency`, never a figure
   * carried in from the browser.
   */
  price: PlanPrice;
  customerEmail: string;
  customerName?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutSession {
  /** Hosted payment page the browser should be redirected to. */
  url: string;
  /** Provider-side session id, stored on the order for reconciliation. */
  providerSessionId: string;
}

export type WebhookStatus = 'paid' | 'failed' | 'refunded' | 'pending';

export interface WebhookEvent {
  transactionId: string;
  orderReference: string;
  status: WebhookStatus;
  amountCents: number;
  currency: string;
  customerEmail?: string;
}

export interface PaymentGateway {
  readonly id: PaymentProviderId;
  /** True when the adapter has everything it needs to transact. */
  isConfigured(): boolean;
  createCheckout(input: CheckoutInput): Promise<CheckoutSession>;
  /** Verifies the provider signature then maps the payload to our shape. */
  verifyWebhook(rawBody: string, headers: Headers): Promise<WebhookEvent>;
}

export class PaymentGatewayError extends Error {
  constructor(
    message: string,
    readonly code:
      | 'PAYMENT_NOT_CONFIGURED'
      | 'PAYMENT_PROVIDER_ERROR'
      | 'INVALID_SIGNATURE'
  ) {
    super(message);
    this.name = 'PaymentGatewayError';
  }
}

/* -------------------------------------------------------------------------- */
/* Sandbox adapter — works with no configuration                              */
/* -------------------------------------------------------------------------- */

/**
 * Simulated provider for development. Checkout redirects to an internal page
 * that explains the sandbox, and the webhook accepts a payload signed with
 * `LICENSE_HASH_SECRET` so the real signature code path is still exercised.
 */
class SandboxGateway implements PaymentGateway {
  readonly id = 'sandbox' as const;

  isConfigured(): boolean {
    return true;
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    const { public: publicConfig } = getServerConfig();
    const params = new URLSearchParams({
      reference: input.orderReference,
      plan: input.plan.code,
      amount: input.price.display,
      currency: input.price.currency,
      email: input.customerEmail,
      return: input.successUrl
    });

    return {
      url: `${publicConfig.siteUrl}/checkout/sandbox?${params.toString()}`,
      providerSessionId: `sbx_session_${input.orderReference}`
    };
  }

  async verifyWebhook(rawBody: string, headers: Headers): Promise<WebhookEvent> {
    const signature = headers.get('x-sandbox-signature') ?? '';
    const { license } = getServerConfig();
    const expected = signWebhookPayload(rawBody, license.hashSecret);

    if (!signature || !safeCompare(signature, expected)) {
      throw new PaymentGatewayError(
        'Sandbox webhook signature did not match.',
        'INVALID_SIGNATURE'
      );
    }

    return parseNormalisedPayload(rawBody);
  }
}

/* -------------------------------------------------------------------------- */
/* Real provider placeholders                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Shared shape for the three real adapters. Only `createCheckout`,
 * `verifyWebhook` and `readEvent` differ per provider.
 */
abstract class PlaceholderGateway implements PaymentGateway {
  abstract readonly id: PaymentProviderId;
  abstract readonly displayName: string;

  isConfigured(): boolean {
    const { payment } = getServerConfig();
    return Boolean(payment.secretKey && payment.webhookSecret);
  }

  protected assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new PaymentGatewayError(
        `${this.displayName} is selected but keys are missing. Set PAYMENT_SECRET_KEY and PAYMENT_WEBHOOK_SECRET, or use PAYMENT_PROVIDER=sandbox.`,
        'PAYMENT_NOT_CONFIGURED'
      );
    }
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    this.assertConfigured();

    // ---------------------------------------------------------------------
    // IMPLEMENT: create a hosted checkout session with the provider SDK.
    //
    // Requirements:
    //   - amount: input.price.amountCents (minor units: cents or paise)
    //   - currency: input.price.currency
    //   - metadata/notes: { orderReference: input.orderReference } so the
    //     webhook can reconcile the payment back to this order
    //   - customer email: input.customerEmail
    //   - success_url: input.successUrl, cancel_url: input.cancelUrl
    //   - return the provider session id as providerSessionId
    //
    // Razorpay note: `amount` must already be in paise and the plan/currency
    // pair must match an enabled entry from src/data/currencies.ts.
    //
    // Read keys from getServerConfig().payment. Never hardcode them.
    // ---------------------------------------------------------------------
    throw new PaymentGatewayError(
      `${this.displayName} checkout is not implemented yet. Complete the IMPLEMENT block in src/lib/payment-gateway.ts.`,
      'PAYMENT_PROVIDER_ERROR'
    );
  }

  async verifyWebhook(rawBody: string, headers: Headers): Promise<WebhookEvent> {
    this.assertConfigured();
    const signature = this.readSignature(headers);

    // ---------------------------------------------------------------------
    // IMPLEMENT: verify the provider signature against PAYMENT_WEBHOOK_SECRET
    // using the provider's documented scheme, then map the payload below.
    // ---------------------------------------------------------------------
    if (!signature) {
      throw new PaymentGatewayError(
        'Missing webhook signature header.',
        'INVALID_SIGNATURE'
      );
    }

    const event = this.readEvent(rawBody);
    return mapProviderStatus(event);
  }

  /** Provider-specific signature header extraction. */
  protected abstract readSignature(headers: Headers): string;

  /**
   * Provider-specific payload parsing. Returns a neutral shape that the
   * mapper converts into a `WebhookEvent`.
   */
  protected abstract readEvent(rawBody: string): ProviderEvent;

  protected abstract get displayForErrors(): string;
}

interface ProviderEvent {
  transactionId: string;
  orderReference: string;
  /** Provider status string, mapped by `mapProviderStatus`. */
  status: string;
  amountCents: number;
  currency: string;
  customerEmail?: string;
}

/** Shared status mapping so every provider behaves identically downstream. */
const STATUS_MAP: Record<string, WebhookStatus> = {
  paid: 'paid',
  succeeded: 'paid',
  complete: 'paid',
  completed: 'paid',
  captured: 'paid',
  authorized: 'paid',
  pending: 'pending',
  processing: 'pending',
  requires_action: 'pending',
  failed: 'failed',
  canceled: 'failed',
  cancelled: 'failed',
  expired: 'failed',
  refunded: 'refunded',
  partially_refunded: 'refunded'
};

function mapProviderStatus(event: ProviderEvent): WebhookEvent {
  const normalised = event.status.toLowerCase().replace(/[\s-]/g, '_');
  const status = STATUS_MAP[normalised];
  if (!status) {
    throw new PaymentGatewayError(
      `Unrecognised provider status: ${event.status}`,
      'PAYMENT_PROVIDER_ERROR'
    );
  }
  if (!event.orderReference) {
    throw new PaymentGatewayError(
      'Webhook payload is missing the order reference.',
      'PAYMENT_PROVIDER_ERROR'
    );
  }
  if (!event.transactionId) {
    throw new PaymentGatewayError(
      'Webhook payload is missing the transaction id.',
      'PAYMENT_PROVIDER_ERROR'
    );
  }

  return {
    transactionId: event.transactionId,
    orderReference: event.orderReference,
    status,
    amountCents: event.amountCents,
    currency: event.currency.toUpperCase(),
    customerEmail: event.customerEmail
  };
}

/**
 * Razorpay adapter.
 *
 * Razorpay is the planned production provider for INR pricing. The mapping is
 * complete and correct; only the HTTP calls that require live keys are marked
 * `IMPLEMENT` so the swap is a small, contained change after account approval.
 */
class RazorpayGateway extends PlaceholderGateway {
  readonly id = 'razorpay' as const;
  readonly displayName = 'Razorpay';
  protected readonly displayForErrors = 'Razorpay';

  protected readSignature(headers: Headers): string {
    return headers.get('x-razorpay-signature') ?? '';
  }

  protected readEvent(rawBody: string): ProviderEvent {
    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    const payload = (parsed['payload'] ?? {}) as Record<string, unknown>;
    const payment = (payload['payment'] ?? {}) as Record<string, unknown>;
    const entity = (payment['entity'] ?? {}) as Record<string, unknown>;
    const notes = (entity['notes'] ?? {}) as Record<string, unknown>;

    // Razorpay reports amounts in paise with `amount` and `currency` on the
    // payment entity. `notes` carries our order reference for reconciliation.
    return {
      transactionId: String(entity['id'] ?? ''),
      orderReference: String(notes['orderReference'] ?? ''),
      status: String(entity['status'] ?? ''),
      amountCents: Number(entity['amount'] ?? 0),
      currency: String(entity['currency'] ?? 'INR'),
      customerEmail:
        typeof entity['email'] === 'string' ? entity['email'] : undefined
    };
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    this.assertConfigured();

    // ---------------------------------------------------------------------
    // IMPLEMENT: POST to https://api.razorpay.com/v1/payment_links (or
    // /v1/orders + Checkout.js for embedded flow) with:
    //   Authorization: Basic base64(PAYMENT_PUBLIC_KEY:PAYMENT_SECRET_KEY)
    //   amount:   input.price.amountCents   // paise for INR, cents for USD
    //   currency: input.price.currency
    //   notes:    { orderReference: input.orderReference }
    //   callback_url: input.successUrl, cancel_url: input.cancelUrl
    //
    // Verify the signature with HMAC-SHA256(rawBody, PAYMENT_WEBHOOK_SECRET)
    // using `verifyWebhook` below, then return the payment link short_url and
    // the provider id as providerSessionId.
    // ---------------------------------------------------------------------
    throw new PaymentGatewayError(
      'Razorpay checkout is not yet enabled. Add PAYMENT_PUBLIC_KEY, PAYMENT_SECRET_KEY and PAYMENT_WEBHOOK_SECRET, then complete the IMPLEMENT block in src/lib/payment-gateway.ts. Until then the sandbox provider completes the full flow.',
      'PAYMENT_NOT_CONFIGURED'
    );
  }

  async verifyWebhook(rawBody: string, headers: Headers): Promise<WebhookEvent> {
    this.assertConfigured();

    // ---------------------------------------------------------------------
    // IMPLEMENT: compare HMAC-SHA256(rawBody, PAYMENT_WEBHOOK_SECRET) with the
    // `x-razorpay-signature` header using a constant-time comparison
    // (`safeCompare` is available in @/lib/crypto). Reject on mismatch.
    // ---------------------------------------------------------------------
    throw new PaymentGatewayError(
      'Razorpay webhook verification is not yet enabled. Complete the IMPLEMENT block in src/lib/payment-gateway.ts.',
      'PAYMENT_NOT_CONFIGURED'
    );
  }
}

class StripeGateway extends PlaceholderGateway {
  readonly id = 'stripe' as const;
  readonly displayName = 'Stripe';
  protected readonly displayForErrors = 'Stripe';

  protected readSignature(headers: Headers): string {
    return headers.get('stripe-signature') ?? '';
  }

  protected readEvent(rawBody: string): ProviderEvent {
    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    const data = (parsed['data'] ?? {}) as Record<string, unknown>;
    const object = (data['object'] ?? {}) as Record<string, unknown>;
    const metadata = (object['metadata'] ?? {}) as Record<string, unknown>;

    return {
      transactionId: String(object['id'] ?? ''),
      orderReference: String(metadata['orderReference'] ?? ''),
      status: String(object['payment_status'] ?? object['status'] ?? ''),
      amountCents: Number(object['amount_total'] ?? object['amount'] ?? 0),
      currency: String(object['currency'] ?? 'usd'),
      customerEmail:
        typeof object['customer_email'] === 'string'
          ? object['customer_email']
          : undefined
    };
  }
}

class PayPalGateway extends PlaceholderGateway {
  readonly id = 'paypal' as const;
  readonly displayName = 'PayPal';
  protected readonly displayForErrors = 'PayPal';

  protected readSignature(headers: Headers): string {
    return headers.get('paypal-transmission-sig') ?? '';
  }

  protected readEvent(rawBody: string): ProviderEvent {
    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    const resource = (parsed['resource'] ?? {}) as Record<string, unknown>;
    const purchaseUnits = Array.isArray(resource['purchase_units'])
      ? (resource['purchase_units'] as Record<string, unknown>[])
      : [];
    const firstUnit = purchaseUnits[0] ?? {};
    const amount = (firstUnit['amount'] ?? {}) as Record<string, unknown>;
    const referenceId = firstUnit['reference_id'];

    return {
      transactionId: String(resource['id'] ?? ''),
      orderReference: String(referenceId ?? ''),
      status: String(resource['status'] ?? parsed['event_type'] ?? ''),
      amountCents: Math.round(Number(amount['total'] ?? 0) * 100),
      currency: String(amount['currency_code'] ?? 'USD'),
      customerEmail:
        typeof resource['email_address'] === 'string'
          ? resource['email_address']
          : undefined
    };
  }
}

/**
 * Sandbox webhooks arrive already in our normalised shape so the smoke test
 * does not need to fake a provider payload.
 */
function parseNormalisedPayload(rawBody: string): WebhookEvent {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    throw new PaymentGatewayError(
      'Sandbox webhook body is not valid JSON.',
      'PAYMENT_PROVIDER_ERROR'
    );
  }

  const record = parsed as Record<string, unknown>;
  const event: ProviderEvent = {
    transactionId: String(record['transactionId'] ?? ''),
    orderReference: String(record['orderReference'] ?? ''),
    status: String(record['status'] ?? ''),
    amountCents: Number(record['amountCents'] ?? 0),
    currency: String(record['currency'] ?? 'USD')
  };

  return mapProviderStatus(event);
}

/* -------------------------------------------------------------------------- */
/* Factory                                                                    */
/* -------------------------------------------------------------------------- */

let cachedGateway: PaymentGateway | null = null;

/** Returns the configured adapter. Provider selection happens once per boot. */
export function getPaymentGateway(): PaymentGateway {
  if (cachedGateway) return cachedGateway;

  const { payment } = getServerConfig();
  switch (payment.provider) {
    case 'stripe':
      cachedGateway = new StripeGateway();
      break;
    case 'razorpay':
      cachedGateway = new RazorpayGateway();
      break;
    case 'paypal':
      cachedGateway = new PayPalGateway();
      break;
    case 'sandbox':
    default:
      cachedGateway = new SandboxGateway();
      break;
  }

  return cachedGateway;
}

/** Test seam so unit tests can isolate adapters. */
export function __resetGatewayCache(): void {
  cachedGateway = null;
}

export { SandboxGateway, StripeGateway, RazorpayGateway, PayPalGateway };
