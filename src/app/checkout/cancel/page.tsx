import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';

export const metadata: Metadata = {
  title: 'Checkout Cancelled',
  description: 'Your checkout was cancelled. No payment was taken.',
  robots: { index: false, follow: false }
};

export default function CheckoutCancelPage() {
  return (
    <Container className="py-20">
      <div className="mx-auto max-w-xl text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-raised text-muted">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </span>

        <h1 className="mt-5 text-2xl font-semibold text-ink">
          Checkout was cancelled
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          No payment was taken and no licence was issued. If you cancelled by
          mistake, you can return to the pricing page and start again — your
          details are not stored until a payment succeeds.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/pricing">Return to pricing</ButtonLink>
          <ButtonLink href="/download" variant="secondary">
            Download the application
          </ButtonLink>
        </div>

        <p className="mt-6 text-xs leading-6 text-muted">
          If you were charged but landed here, contact support with your order
          reference and we will resolve it quickly.
        </p>
      </div>
    </Container>
  );
}
