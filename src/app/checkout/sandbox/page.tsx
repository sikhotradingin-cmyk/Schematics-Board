import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerConfig } from '@/lib/config';
import { getPlan, isPlanCode } from '@/data/plans';
import { getPlanPrice, isSupportedCurrency } from '@/data/currencies';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Section';
import { confirmSandboxPayment } from './actions';

export const metadata: Metadata = {
  title: 'Sandbox Checkout',
  description: 'Simulated payment page used while the payment gateway is being connected.',
  robots: { index: false, follow: false }
};

export const dynamic = 'force-dynamic';

interface PageProps {
  // Next.js 15 delivers search params as a promise.
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function read(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export default async function SandboxCheckoutPage({ searchParams }: PageProps) {
  const config = getServerConfig();

  // The sandbox page must not be reachable once a real provider is live.
  if (config.payment.provider !== 'sandbox') {
    redirect('/pricing');
  }

  const params = await searchParams;
  const reference = read(params['reference']);
  const planCode = read(params['plan']);
  const email = read(params['email']);
  const requestedCurrency = read(params['currency']);

  if (!reference || !isPlanCode(planCode)) {
    redirect('/pricing');
  }

  const plan = getPlan(planCode);
  const price = getPlanPrice(
    plan.code,
    isSupportedCurrency(requestedCurrency) ? requestedCurrency : 'USD'
  );

  return (
    <Container className="py-16">
      <div className="mx-auto max-w-lg">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-ink">Sandbox checkout</h1>
          <Badge tone="brand">Test mode</Badge>
        </div>

        <p className="mt-2 text-sm leading-6 text-muted">
          No real payment is taken. This page simulates a successful provider
          confirmation so the full licence issuance and activation flow can be
          verified before live gateway keys are added.
        </p>

        <dl className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
          {[
            { label: 'Order reference', value: reference },
            { label: 'Plan', value: plan.name },
            { label: 'Amount', value: `${price.display} ${price.currency}` },
            { label: 'Email', value: email || 'not provided' },
            { label: 'Validity', value: plan.validityDays === null ? 'Lifetime' : `${plan.validityDays} days` },
            { label: 'Devices', value: `Up to ${plan.deviceLimit}` }
          ].map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-4 px-5 py-3">
              <dt className="text-xs font-semibold uppercase tracking-caps text-muted">
                {row.label}
              </dt>
              <dd className="truncate text-sm font-medium text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>

        <form action={confirmSandboxPayment} className="mt-6">
          <input type="hidden" name="reference" value={reference} />
          <input type="hidden" name="plan" value={plan.code} />
          <input type="hidden" name="currency" value={price.currency} />
          <button
            type="submit"
            className="w-full rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
          >
            Simulate successful payment
          </button>
        </form>

        <p className="mt-4 text-center text-xs leading-6 text-muted">
          Switch to a live provider by setting{' '}
          <code className="rounded border border-line bg-surface-raised px-1 py-0.5 font-mono text-[0.7rem]">
            PAYMENT_PROVIDER
          </code>{' '}
          and adding gateway keys. See the README for the exact steps.
        </p>

        <p className="mt-6 text-center text-xs text-muted">
          <Link href="/pricing" className="font-medium text-brand-strong hover:underline">
            Back to pricing
          </Link>
        </p>
      </div>
    </Container>
  );
}
