/**
 * Pricing layer tests.
 *
 * Verifies that the server-side price table is authoritative, that regional
 * pricing is gated behind an environment flag, and that a tampered or
 * unsupported currency can never change the amount charged.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_CURRENCY,
  enabledCurrencies,
  getPlanPrice,
  getPlanPrices,
  isInrPricingEnabled,
  isSupportedCurrency
} from '@/data/currencies';

const originalFlag = process.env.NEXT_PUBLIC_ENABLE_INR_PRICING;

function setInrFlag(value: string | undefined): void {
  if (value === undefined) {
    delete process.env.NEXT_PUBLIC_ENABLE_INR_PRICING;
  } else {
    process.env.NEXT_PUBLIC_ENABLE_INR_PRICING = value;
  }
}

afterEach(() => {
  setInrFlag(originalFlag);
});

describe('currency enablement', () => {
  it('defaults to USD only when the flag is absent', () => {
    setInrFlag(undefined);
    expect(isInrPricingEnabled()).toBe(false);
    expect(enabledCurrencies()).toEqual(['USD']);
  });

  it('adds INR only when the flag is exactly "true"', () => {
    setInrFlag('true');
    expect(isInrPricingEnabled()).toBe(true);
    expect(enabledCurrencies()).toEqual(['USD', 'INR']);
  });

  it('ignores truthy-looking values that are not "true"', () => {
    for (const value of ['1', 'yes', 'on', 'enabled', '']) {
      setInrFlag(value);
      expect(isInrPricingEnabled()).toBe(false);
    }
  });

  it('tolerates surrounding whitespace and casing in the flag value', () => {
    // Env values pasted from a dashboard often carry stray case or spaces;
    // the parser trims and case-folds so a valid flag is not silently ignored.
    for (const value of ['TRUE', ' True ', 'tRuE']) {
      setInrFlag(value);
      expect(isInrPricingEnabled()).toBe(true);
    }
  });

  it('recognises supported currency codes case-insensitively', () => {
    expect(isSupportedCurrency('usd')).toBe(true);
    expect(isSupportedCurrency('INR')).toBe(true);
    expect(isSupportedCurrency('EUR')).toBe(false);
    expect(isSupportedCurrency(null)).toBe(false);
    expect(isSupportedCurrency(20)).toBe(false);
  });
});

describe('authoritative prices', () => {
  beforeEach(() => {
    setInrFlag('true');
  });

  it('prices the 6-month plan at 2000 minor units in USD', () => {
    const price = getPlanPrice('SIX_MONTH', 'USD');
    expect(price.amountCents).toBe(2000);
    expect(price.currency).toBe('USD');
    expect(price.display).toBe('$20');
  });

  it('prices the lifetime plan at 20000 minor units in USD', () => {
    const price = getPlanPrice('LIFETIME', 'USD');
    expect(price.amountCents).toBe(20000);
    expect(price.display).toBe('$200');
  });

  it('prices the 6-month plan at 190000 paise in INR', () => {
    const price = getPlanPrice('SIX_MONTH', 'INR');
    expect(price.amountCents).toBe(190_000);
    expect(price.currency).toBe('INR');
    expect(price.display).toBe('₹1,900');
  });

  it('prices the lifetime plan at 1900000 paise in INR', () => {
    const price = getPlanPrice('LIFETIME', 'INR');
    expect(price.amountCents).toBe(1_900_000);
    expect(price.display).toBe('₹19,000');
  });

  it('uses integers only, so no floating-point drift reaches a gateway', () => {
    for (const code of ['SIX_MONTH', 'LIFETIME'] as const) {
      for (const currency of ['USD', 'INR'] as const) {
        expect(Number.isInteger(getPlanPrice(code, currency).amountCents)).toBe(true);
      }
    }
  });
});

describe('currency fallback', () => {
  it('falls back to USD when INR is requested but not enabled', () => {
    setInrFlag(undefined);
    const price = getPlanPrice('SIX_MONTH', 'INR');
    expect(price.currency).toBe(DEFAULT_CURRENCY);
    expect(price.amountCents).toBe(2000);
  });

  it('defaults to USD when no currency is supplied', () => {
    setInrFlag('true');
    expect(getPlanPrice('LIFETIME').currency).toBe('USD');
  });

  it('returns one price per enabled currency', () => {
    setInrFlag(undefined);
    expect(getPlanPrices('SIX_MONTH')).toHaveLength(1);

    setInrFlag('true');
    expect(getPlanPrices('SIX_MONTH')).toHaveLength(2);
  });
});

describe('the plan catalogue and price table stay in agreement', () => {
  it('every catalogue plan has a USD price entry', async () => {
    const { PLANS } = await import('@/data/plans');
    setInrFlag('true');

    for (const plan of PLANS) {
      const usd = getPlanPrice(plan.code, 'USD');
      expect(usd.amountCents).toBeGreaterThan(0);
      expect(usd.currency).toBe('USD');
    }
  });

  it('the advertised catalogue price matches the charged amount', async () => {
    const { PLANS } = await import('@/data/plans');
    setInrFlag(undefined);

    for (const plan of PLANS) {
      // Reactivating the marketing figure: if someone edits plans.ts without
      // updating currencies.ts, this test fails before the mismatch can ship.
      expect(getPlanPrice(plan.code, 'USD').amountCents).toBe(plan.priceCents);
    }
  });
});
