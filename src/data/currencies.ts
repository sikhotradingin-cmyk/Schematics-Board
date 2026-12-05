/**
 * Multi-currency price table.
 *
 * Plans are marketed in US dollars. Regional pricing (INR) is defined here so
 * that flipping a single environment flag enables local-currency checkout once
 * the payment gateway has approved the account — no code changes required in
 * the pricing page, the checkout route, or the licence issuance path.
 *
 * The table is the single server-authoritative source of amounts. A client may
 * request a currency but never an amount; `getPlanPrice` resolves the figure
 * from this table so a tampered request cannot alter what is charged.
 */

import type { PlanCode, SupportedCurrency } from '@/types';

export interface PlanPrice {
  currency: SupportedCurrency;
  /**
   * Amount in minor units: cents for USD, paise for INR. Storing minor units
   * avoids floating-point rounding in every gateway integration.
   */
  amountCents: number;
  /** Pre-formatted label for server-rendered copy, e.g. "$20" or "₹1,900". */
  display: string;
}

/**
 * Regional prices are placeholders pending payment-gateway approval and are
 * only surfaced when `NEXT_PUBLIC_ENABLE_INR_PRICING=true`. Confirm the final
 * figures before enabling.
 */
const PRICE_TABLE: Record<PlanCode, Record<SupportedCurrency, PlanPrice>> = {
  SIX_MONTH: {
    USD: { currency: 'USD', amountCents: 2000, display: '$20' },
    INR: { currency: 'INR', amountCents: 190_000, display: '₹1,900' }
  },
  LIFETIME: {
    USD: { currency: 'USD', amountCents: 20_000, display: '$200' },
    INR: { currency: 'INR', amountCents: 1_900_000, display: '₹19,000' }
  }
};

export const DEFAULT_CURRENCY: SupportedCurrency = 'USD';

const ALL_CURRENCIES: SupportedCurrency[] = ['USD', 'INR'];

export function isSupportedCurrency(value: unknown): value is SupportedCurrency {
  return typeof value === 'string' && (ALL_CURRENCIES as string[]).includes(value.toUpperCase());
}

/**
 * Whether regional (INR) pricing is exposed. Defaults to false so the public
 * site presents a single, unambiguous USD price until the gateway is approved.
 */
export function isInrPricingEnabled(): boolean {
  return (process.env.NEXT_PUBLIC_ENABLE_INR_PRICING ?? '').trim().toLowerCase() === 'true';
}

/** Currencies currently offered on the public site. */
export function enabledCurrencies(): SupportedCurrency[] {
  return isInrPricingEnabled() ? ALL_CURRENCIES : [DEFAULT_CURRENCY];
}

/**
 * Resolves the authoritative price for a plan in a currency. Falls back to the
 * default currency when the requested one is not enabled, so an unexpected
 * value can never reach the gateway.
 */
export function getPlanPrice(
  planCode: PlanCode,
  currency: SupportedCurrency = DEFAULT_CURRENCY
): PlanPrice {
  const resolved = isInrPricingEnabled() && currency === 'INR' ? 'INR' : DEFAULT_CURRENCY;
  return PRICE_TABLE[planCode][resolved];
}

/** Every price for a plan, used by the pricing page when INR is enabled. */
export function getPlanPrices(planCode: PlanCode): PlanPrice[] {
  return enabledCurrencies().map((currency) => PRICE_TABLE[planCode][currency]);
}
