'use client';

import { useState } from 'react';
import { CopyField } from '@/components/CopyField';
import type { PlanCode } from '@/types';

interface RevealKeyProps {
  licenseKey: string;
  planCode: PlanCode;
  expiresAt: string | null;
  email: string;
}

/**
 * Shows the one-time licence key plus the activation steps. The key is
 * rendered server-side into the page, so this component only handles the
 * progressive enhancement (copy button, checklist state).
 */
export function RevealKey({ licenseKey, planCode, expiresAt, email }: RevealKeyProps) {
  const [confirmed, setConfirmed] = useState(false);

  const expiryLabel = expiresAt
    ? new Date(expiresAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : 'No expiry';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-success/30 bg-success/[0.06] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">Your licence key</h2>
          <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
            Payment confirmed
          </span>
        </div>

        <div className="mt-4">
          <CopyField
            label="Licence key"
            value={licenseKey}
            mono
            hint="Hyphens are optional when you paste this into the application."
          />
        </div>

        <dl className="mt-5 grid gap-4 border-t border-success/20 pt-4 sm:grid-cols-3">
          <div>
            <dt className="text-[0.7rem] font-semibold uppercase tracking-caps text-muted">
              Plan
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-ink">
              {planCode === 'LIFETIME' ? 'Lifetime' : '6-Month'}
            </dd>
          </div>
          <div>
            <dt className="text-[0.7rem] font-semibold uppercase tracking-caps text-muted">
              Valid until
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-ink">{expiryLabel}</dd>
          </div>
          <div>
            <dt className="text-[0.7rem] font-semibold uppercase tracking-caps text-muted">
              Delivered to
            </dt>
            <dd className="mt-0.5 truncate text-sm font-medium text-ink">{email}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-warning/30 bg-warning/[0.06] p-5">
        <p className="text-sm leading-6 text-ink">
          <span className="font-semibold">Save this key now.</span> It is shown in
          full on this page and is included in your confirmation email. We keep
          only a hash and the last four characters, so we cannot resend the full
          key later.
        </p>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-ink">Activate the application</h2>
        <ol className="mt-3 space-y-2 text-sm leading-6 text-muted">
          <li>1. Open Schematics Board on your desktop.</li>
          <li>2. Choose the activation option on the welcome screen.</li>
          <li>3. Paste the key above and confirm.</li>
          <li>4. The workspace unlocks once the key is verified.</li>
        </ol>

        <label className="mt-5 flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-surface-raised p-3.5">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-line text-brand focus:ring-brand"
          />
          <span className="text-xs leading-5 text-muted">
            I have saved my licence key somewhere secure.
          </span>
        </label>

        {confirmed ? (
          <p className="mt-3 text-xs font-medium text-success" role="status">
            Key saved. You can close this page.
          </p>
        ) : null}
      </div>
    </div>
  );
}
