'use client';

import { useEffect } from 'react';

/**
 * Last-resort boundary for failures in the root layout itself.
 *
 * It must render its own <html> and <body> because the layout is unavailable,
 * so styles are kept inline rather than relying on Tailwind class injection.
 */
export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[global error]', error.digest ?? error.message);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f6f8fb',
          color: '#0d1524',
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
          padding: '2rem'
        }}
      >
        <main style={{ maxWidth: '34rem' }}>
          <p
            style={{
              margin: 0,
              fontSize: '0.75rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#b45309',
              fontWeight: 600
            }}
          >
            Service error
          </p>
          <h1
            style={{
              margin: '0.75rem 0 0',
              fontSize: '1.6rem',
              lineHeight: 1.25,
              fontWeight: 600
            }}
          >
            Schematics Board is temporarily unavailable
          </h1>
          <p
            style={{
              margin: '0.85rem 0 0',
              fontSize: '0.9rem',
              lineHeight: 1.75,
              color: '#55637a'
            }}
          >
            The application shell failed to load. Reloading usually resolves this.
            Nothing about your licence or order has been affected.
          </p>
          {error.digest ? (
            <p
              style={{
                margin: '1rem 0 0',
                fontFamily: 'ui-monospace, Consolas, monospace',
                fontSize: '0.75rem',
                color: '#55637a'
              }}
            >
              Reference: {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: '1.6rem',
              background: '#0f7f9c',
              color: '#ffffff',
              border: 'none',
              borderRadius: '0.5rem',
              padding: '0.7rem 1.3rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
