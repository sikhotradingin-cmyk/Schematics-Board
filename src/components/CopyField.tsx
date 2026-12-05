'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface CopyFieldProps {
  label: string;
  value: string;
  /** Renders the value in a monospace style suited to keys and hashes. */
  mono?: boolean;
  hint?: string;
}

/**
 * Read-only value with a copy button. Uses the Clipboard API where available
 * and falls back to text selection so the value is never trapped.
 */
export function CopyField({ label, value, mono = false, hint }: CopyFieldProps) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const copy = useCallback(async () => {
    setError(null);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        inputRef.current?.select();
        const succeeded = document.execCommand('copy');
        if (!succeeded) throw new Error('Copy command was rejected.');
      }
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('Copy is unavailable — select the value and copy it manually.');
    }
  }, [value]);

  return (
    <div className="w-full">
      <label
        htmlFor={`copy-${label.replace(/\s+/g, '-').toLowerCase()}`}
        className="mb-1.5 block text-xs font-semibold uppercase tracking-caps text-muted"
      >
        {label}
      </label>
      <div className="flex items-stretch gap-2">
        <input
          ref={inputRef}
          id={`copy-${label.replace(/\s+/g, '-').toLowerCase()}`}
          readOnly
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          className={[
            'min-w-0 flex-1 rounded-lg border border-line bg-surface-raised px-3 py-2.5 text-sm text-ink',
            mono ? 'font-mono tracking-wide' : ''
          ].join(' ').trim()}
        />
        <button
          type="button"
          onClick={copy}
          className="shrink-0 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand/60 hover:text-brand-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div aria-live="polite" className="mt-1.5 min-h-[1.1rem]">
        {error ? (
          <p className="text-xs text-warning">{error}</p>
        ) : copied ? (
          <p className="text-xs text-success">Copied to clipboard.</p>
        ) : hint ? (
          <p className="text-xs text-muted">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}
