/**
 * Plan catalogue — the single source of truth for pricing and entitlement
 * policy. Imported by marketing pages (client-safe) and by server routes,
 * which re-resolve the plan server-side so a tampered request can never
 * change the amount charged.
 */

import type { PlanCode, PlanSummary } from '@/types';

const SIX_MONTH_DAYS = 180;

export const SIX_MONTH_PLAN: PlanSummary = {
  code: 'SIX_MONTH',
  name: '6-Month Access',
  tagline: 'Full reference workspace for a single repair season.',
  price: 20,
  priceCents: 2000,
  currency: 'USD',
  periodLabel: '6 months',
  validityDays: SIX_MONTH_DAYS,
  deviceLimit: 2,
  note: 'One-time payment. Renew when the period ends — nothing is charged automatically.',
  features: [
    'Full schematic and board layout viewer',
    'Motherboard diagram and bitmap reference library',
    'Diode mode and voltage measurement baselines',
    'Component placement and connector maps',
    'Search across every published hardware family',
    'Activate on up to 2 devices',
    'Email support within one business day',
    'All catalogue updates released during your period'
  ]
};

export const LIFETIME_PLAN: PlanSummary = {
  code: 'LIFETIME',
  name: 'Lifetime Access',
  tagline: 'One payment, permanent access to the reference library.',
  price: 200,
  priceCents: 20000,
  currency: 'USD',
  periodLabel: 'Lifetime',
  validityDays: null,
  deviceLimit: 3,
  note: 'One-time payment. Your licence never expires and includes future catalogue updates.',
  features: [
    'Everything included in the 6-Month plan',
    'No renewal — the licence never expires',
    'Priority catalogue updates as families are added',
    'Activate on up to 3 devices',
    'Priority technical support',
    'Measurement baseline contributions reviewed first',
    'Portable licence across hardware upgrades',
    'Transfer between owned devices with support assistance'
  ],
  highlighted: true
};

export const PLANS: PlanSummary[] = [SIX_MONTH_PLAN, LIFETIME_PLAN];

const PLAN_BY_CODE: Record<PlanCode, PlanSummary> = {
  SIX_MONTH: SIX_MONTH_PLAN,
  LIFETIME: LIFETIME_PLAN
};

/** Lookup used by API routes after validating the incoming plan code. */
export function getPlan(code: PlanCode): PlanSummary {
  return PLAN_BY_CODE[code];
}

export function isPlanCode(value: unknown): value is PlanCode {
  return value === 'SIX_MONTH' || value === 'LIFETIME';
}

/** Price display helper so formatting stays consistent across pages. */
export function formatPrice(plan: PlanSummary): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: plan.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(plan.price);
}
