'use client';

import { useId, useState, type FormEvent } from 'react';
import type { ApiResponse, CheckoutResult, PlanSummary, SupportedCurrency } from '@/types';
import { Badge, CodeBadge } from '@/components/ui/Badge';

interface PricingCardProps {
  plan: PlanSummary;
  /** Authoritative display price, resolved server-side from the price table. */
  priceDisplay: string;
  /** Currency the display price is quoted in. */
  priceCurrency: SupportedCurrency;
  /** Alternative currency price when regional pricing is enabled. */
  alternatePrice?: { currency: SupportedCurrency; display: string };
}

type State = 'idle' | 'submitting' | 'error';

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="42 14"
        opacity="0.9"
      />
    </svg>
  );
}

/**
 * Plan card with an inline checkout form.
 *
 * The client submits only the plan code, currency preference and customer
 * details. The server resolves the amount from `src/data/currencies.ts`, so the
 * price can never be manipulated from the browser.
 */
export function PricingCard({
  plan,
  priceDisplay,
  priceCurrency,
  alternatePrice
}: PricingCardProps) {
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const fieldId = useId();

  const submitting = state === 'submitting';
  const periodSuffix = plan.validityDays === null ? 'once' : `for ${plan.periodLabel}`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const name = String(data.get('name') ?? '').trim();
    const currency = String(data.get('currency') ?? priceCurrency);

    setState('submitting');

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planCode: plan.code,
          email,
          name: name || undefined,
          currency,
          successPath: '/checkout/success',
          cancelPath: '/checkout/cancel'
        })
      });

      const payload = (await response.json()) as ApiResponse<CheckoutResult>;

      if (!payload.ok) {
        setState('error');
        setError(payload.error.message);
        return;
      }

      window.location.assign(payload.data.checkoutUrl);
    } catch {
      setState('error');
      setError(
        'Could not reach the checkout service. Check your connection and try again.'
      );
    }
  }

  const inputClass =
    'w-full rounded-lg border border-line bg-surface-raised px-3 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:opacity-60';

  return (
    <article
      className={[
        'relative flex h-full flex-col rounded-xl border bg-surface p-6 shadow-card transition-shadow hover:shadow-lift sm:p-7',
        plan.highlighted ? 'border-brand ring-1 ring-brand/20' : 'border-line'
      ].join(' ')}
      aria-labelledby={`plan-${plan.code}`}
    >
      {plan.highlighted ? (
        <span className="absolute -top-3 left-6">
          <Badge tone="brand">Best value</Badge>
        </span>
      ) : null}

      <header>
        <div className="flex items-center justify-between gap-3">
          <h2 id={`plan-${plan.code}`} className="text-lg font-semibold text-ink">
            {plan.name}
          </h2>
          <CodeBadge>{plan.code}</CodeBadge>
        </div>
        <p className="mt-1.5 text-sm leading-6 text-muted">{plan.tagline}</p>

        <div className="mt-6 flex flex-wrap items-baseline gap-2">
          <span className="text-4xl font-semibold tracking-tight text-ink sb-tabular">
            {priceDisplay}
          </span>
          <span className="text-sm text-muted">{periodSuffix}</span>
        </div>
        {alternatePrice ? (
          <p className="mt-1.5 text-xs text-muted">
            or {alternatePrice.display} in {alternatePrice.currency}
          </p>
        ) : null}
        <p className="mt-2 text-xs leading-5 text-muted">{plan.note}</p>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-3 border-y border-line py-4">
        <div>
          <dt className="text-[0.7rem] font-semibold uppercase tracking-caps text-muted">
            Validity
          </dt>
          <dd className="mt-0.5 text-sm font-medium text-ink">
            {plan.validityDays === null ? 'No expiry' : `${plan.validityDays} days`}
          </dd>
        </div>
        <div>
          <dt className="text-[0.7rem] font-semibold uppercase tracking-caps text-muted">
            Devices
          </dt>
          <dd className="mt-0.5 text-sm font-medium text-ink">
            Up to {plan.deviceLimit}
          </dd>
        </div>
      </dl>

      <ul className="mt-5 flex-1 space-y-2.5">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm text-muted">
            <svg
              viewBox="0 0 24 24"
              className="mt-0.5 h-4 w-4 shrink-0 text-brand"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
            <span className="leading-6">{feature}</span>
          </li>
        ))}
      </ul>

      <div className="mt-7">
        {showForm ? (
          <form
            onSubmit={onSubmit}
            className="space-y-3"
            noValidate
            aria-busy={submitting}
          >
            <div>
              <label
                htmlFor={`${fieldId}-email`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-caps text-muted"
              >
                Email for delivery
              </label>
              <input
                id={`${fieldId}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@workshop.com"
                disabled={submitting}
                aria-required="true"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor={`${fieldId}-name`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-caps text-muted"
              >
                Name <span className="font-normal normal-case">(optional)</span>
              </label>
              <input
                id={`${fieldId}-name`}
                name="name"
                type="text"
                autoComplete="name"
                maxLength={120}
                disabled={submitting}
                className={inputClass}
              />
            </div>

            {alternatePrice ? (
              <div>
                <label
                  htmlFor={`${fieldId}-currency`}
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-caps text-muted"
                >
                  Currency
                </label>
                <select
                  id={`${fieldId}-currency`}
                  name="currency"
                  defaultValue={priceCurrency}
                  disabled={submitting}
                  className={inputClass}
                  aria-describedby={`${fieldId}-currency-hint`}
                >
                  {[priceCurrency, alternatePrice.currency].map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
                <p id={`${fieldId}-currency-hint`} className="mt-1 text-[0.7rem] text-muted">
                  Charged in the currency you select. The amount is confirmed on the
                  payment page.
                </p>
              </div>
            ) : (
              <input type="hidden" name="currency" value={priceCurrency} />
            )}

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className={[
                'flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                plan.highlighted
                  ? 'bg-brand text-white hover:bg-brand-strong'
                  : 'bg-deep text-white hover:bg-deep-soft'
              ].join(' ')}
            >
              {submitting ? (
                <>
                  <Spinner />
                  Opening secure checkout…
                </>
              ) : (
                `Continue to payment · ${priceDisplay}`
              )}
            </button>

            <p className="text-center text-[0.7rem] leading-5 text-muted">
              Secure checkout. No automatic renewal. Prices in {priceCurrency}.
            </p>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className={[
              'w-full rounded-lg px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              plan.highlighted
                ? 'bg-brand text-white hover:bg-brand-strong'
                : 'border border-line bg-surface text-ink hover:border-brand/60 hover:text-brand-strong'
            ].join(' ')}
          >
            Choose {plan.name}
          </button>
        )}

        {error ? (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-md bg-warning/10 px-3 py-2"
          >
            <svg
              viewBox="0 0 24 24"
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16h.01" />
            </svg>
            <p className="text-xs leading-5 text-warning">{error}</p>
          </div>
        ) : null}
      </div>
    </article>
  );
}
