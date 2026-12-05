'use client';

import { useEffect } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';

/**
 * Route-level error boundary.
 *
 * Renders inside the root layout, so navigation and footer remain usable. The
 * digest is surfaced for support without exposing a stack trace to the visitor.
 */
export default function RouteError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Server logs already capture the detail; this keeps the client trace.
    console.error('[route error]', error.digest ?? error.message);
  }, [error]);

  return (
    <Container className="py-24">
      <div className="mx-auto max-w-xl">
        <p className="font-mono text-xs uppercase tracking-caps text-warning">
          Something went wrong
        </p>
        <h1 className="mt-3 text-2xl font-semibold leading-tight text-ink sm:text-3xl">
          This page could not be loaded
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          The error has been logged. You can retry, or return to a page that is
          known to work. If the problem persists, contact support with the
          reference below.
        </p>

        {error.digest ? (
          <p className="mt-4 rounded-lg border border-line bg-surface-raised px-3.5 py-2.5 font-mono text-xs text-muted">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Button onClick={reset} size="md">
            Try again
          </Button>
          <ButtonLink href="/" variant="secondary" size="md">
            Back to overview
          </ButtonLink>
          <ButtonLink href="/pricing" variant="ghost" size="md">
            View pricing
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
