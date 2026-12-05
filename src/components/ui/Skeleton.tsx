/**
 * Skeleton primitives used by route-level loading states.
 *
 * `aria-hidden` keeps placeholder markup out of the accessibility tree, and the
 * wrapper carries `role="status"` so screen readers announce that content is
 * loading instead of reading meaningless blocks.
 */

export function SkeletonBar({ className }: { className?: string }) {
  return (
    <div
      className={[
        'animate-pulse rounded-md bg-line/70',
        className ?? 'h-4 w-full'
      ].join(' ')}
    />
  );
}

export function SkeletonPanel({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={[
        'rounded-xl border border-line bg-surface p-6 shadow-card',
        className ?? ''
      ].join(' ')}
    >
      <SkeletonBar className="h-3 w-24" />
      <SkeletonBar className="mt-4 h-6 w-3/4" />
      <SkeletonBar className="mt-2.5 h-4 w-full" />
      <SkeletonBar className="mt-2 h-4 w-5/6" />
      <div className="mt-6 space-y-2.5">
        <SkeletonBar className="h-4 w-full" />
        <SkeletonBar className="h-4 w-full" />
        <SkeletonBar className="h-4 w-2/3" />
      </div>
      <SkeletonBar className="mt-7 h-10 w-full rounded-lg" />
    </div>
  );
}

/** Shared announceable wrapper for a loading route. */
export function LoadingRegion({
  label,
  children
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
