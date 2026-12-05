import type { ReactNode } from 'react';

type BadgeTone = 'brand' | 'neutral' | 'success' | 'onDark';

const TONES: Record<BadgeTone, string> = {
  brand: 'border-brand/25 bg-brand-soft text-brand-strong',
  neutral: 'border-line bg-surface-raised text-muted',
  success: 'border-success/25 bg-success/10 text-success',
  onDark: 'border-white/15 bg-white/10 text-white'
};

export function Badge({
  children,
  tone = 'neutral',
  className
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
        TONES[tone],
        className ?? ''
      ].join(' ').trim()}
    >
      {children}
    </span>
  );
}

/** Small monospace pill for technical labels such as plan codes. */
export function CodeBadge({ children }: { children: ReactNode }) {
  return (
    <code className="rounded border border-line bg-surface-raised px-1.5 py-0.5 font-mono text-[0.7rem] font-medium tracking-tight text-muted">
      {children}
    </code>
  );
}
