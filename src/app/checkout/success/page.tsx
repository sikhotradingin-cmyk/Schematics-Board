import type { Metadata } from 'next';
import Link from 'next/link';
import { getServerConfig } from '@/lib/config';
import { prisma, isDatabaseConfigured } from '@/lib/db';
import { readDeliveryToken } from '@/lib/license';
import { revealForOrder } from '@/models/LicenseKey';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';
import { RevealKey } from './RevealKey';
import type { PlanCode } from '@/types';

export const metadata: Metadata = {
  title: 'Order Confirmation',
  description: 'Your Schematics Board licence key and activation steps.',
  robots: { index: false, follow: false }
};

export const dynamic = 'force-dynamic';

interface PageProps {
  // Next.js 15 delivers search params as a promise.
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function PendingState() {
  return (
    <Container className="py-20">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-2xl font-semibold text-ink">Confirming your payment</h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          We have not received the payment confirmation yet. This usually takes a
          few seconds. Refresh this page — your licence key appears here as soon
          as the payment provider confirms the transaction.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <ButtonLink href="/checkout/success" variant="secondary">
            Refresh
          </ButtonLink>
          <ButtonLink href="/download">Download the app</ButtonLink>
        </div>
      </div>
    </Container>
  );
}

function InvalidState() {
  return (
    <Container className="py-20">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-2xl font-semibold text-ink">
          This confirmation link is no longer valid
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          The link may have expired or been opened on a different device. Check
          your email for the confirmation message containing your licence key, or
          contact support with your order reference.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <ButtonLink href="/pricing" variant="secondary">
            View plans
          </ButtonLink>
          <ButtonLink href="/download">Download the app</ButtonLink>
        </div>
      </div>
    </Container>
  );
}

export default async function CheckoutSuccessPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const rawToken = params['token'];
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;

  if (!token || !isDatabaseConfigured()) {
    return <PendingState />;
  }

  const config = getServerConfig();
  const orderId = readDeliveryToken(token, config.license.entitlementTokenSecret);

  if (!orderId) {
    return <InvalidState />;
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { license: true }
  });

  if (!order) {
    return <InvalidState />;
  }

  if (order.status !== 'PAID') {
    return <PendingState />;
  }

  const revealed = await revealForOrder(order.id, config.license.encryptionSecret);

  return (
    <div className="bg-canvas">
      <Container className="py-12 sm:py-16">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-brand-strong">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-ink">
              Order confirmation
            </li>
          </ol>
        </nav>

        <div className="mt-6 max-w-2xl">
          <h1 className="text-3xl font-semibold leading-tight text-ink">
            Thank you — your licence is ready
          </h1>
          <p className="mt-2 text-sm leading-7 text-muted">
            Order reference{' '}
            <span className="font-mono text-ink">{order.reference}</span>
          </p>
        </div>

        <div className="mt-8 max-w-2xl">
          {revealed ? (
            <RevealKey
              licenseKey={revealed.plaintextKey}
              planCode={order.planCode as PlanCode}
              expiresAt={
                revealed.license.expiresAt
                  ? revealed.license.expiresAt.toISOString()
                  : null
              }
              email={order.customerEmail}
            />
          ) : (
            <div className="rounded-xl border border-warning/30 bg-warning/[0.06] p-6">
              <h2 className="text-sm font-semibold text-ink">
                Payment received, key still generating
              </h2>
              <p className="mt-2 text-sm leading-7 text-muted">
                The licence is being issued. Refresh this page in a moment — the
                key will appear as soon as issuance completes.
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/download" size="md">
              Download the application
            </ButtonLink>
            <ButtonLink href="/" variant="secondary" size="md">
              Back to overview
            </ButtonLink>
          </div>
        </div>
      </Container>
    </div>
  );
}
