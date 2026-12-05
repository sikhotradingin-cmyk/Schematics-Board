import { SectionHeading } from '@/components/ui/Section';

interface Feature {
  title: string;
  description: string;
  icon: 'layout' | 'search' | 'gauge' | 'layers' | 'chip' | 'shield';
}

const FEATURES: Feature[] = [
  {
    title: 'Board layout and bitmap viewer',
    description:
      'Pan and zoom layered board views with component outlines, connector boundaries and silkscreen labels kept legible at any scale.',
    icon: 'layout'
  },
  {
    title: 'Circuit reference review',
    description:
      'Follow power rails, signal paths and component relationships in structured reference diagrams rather than guessing from a photo.',
    icon: 'layers'
  },
  {
    title: 'Diode and voltage baselines',
    description:
      'Compare your reading against healthy-board baselines to decide quickly whether a rail or component is behaving correctly.',
    icon: 'gauge'
  },
  {
    title: 'Fast cross-catalogue search',
    description:
      'Search by model family, board area, component designation or measurement type and jump straight to the relevant reference.',
    icon: 'search'
  },
  {
    title: 'Component identification',
    description:
      'Package marking lookups, value references and cross-reference tables help identify parts that carry no readable label.',
    icon: 'chip'
  },
  {
    title: 'Works offline after activation',
    description:
      'A short-lived entitlement is cached locally, so a dropped connection does not stop you mid-diagnosis.',
    icon: 'shield'
  }
];

function FeatureIcon({ name }: { name: Feature['icon'] }) {
  const common = {
    className: 'h-5 w-5',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true
  };

  switch (name) {
    case 'layout':
      return (
        <svg viewBox="0 0 24 24" {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M9 20V9" />
        </svg>
      );
    case 'layers':
      return (
        <svg viewBox="0 0 24 24" {...common}>
          <path d="M12 3l9 5-9 5-9-5 9-5z" />
          <path d="M3 13l9 5 9-5" />
        </svg>
      );
    case 'gauge':
      return (
        <svg viewBox="0 0 24 24" {...common}>
          <path d="M4 17a8 8 0 1 1 16 0" />
          <path d="M12 17l4-5" />
        </svg>
      );
    case 'search':
      return (
        <svg viewBox="0 0 24 24" {...common}>
          <circle cx="11" cy="11" r="6" />
          <path d="M20 20l-3.6-3.6" />
        </svg>
      );
    case 'chip':
      return (
        <svg viewBox="0 0 24 24" {...common}>
          <rect x="7" y="7" width="10" height="10" rx="1.5" />
          <path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" {...common}>
          <path d="M12 3l7 3v6c0 4.2-2.9 7.5-7 9-4.1-1.5-7-4.8-7-9V6l7-3z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
  }
}

export function FeatureGrid({ headingId = 'features-heading' }: { headingId?: string }) {
  return (
    <div>
      <SectionHeading
        id={headingId}
        eyebrow="Reference workspace"
        title="Everything a board-level diagnosis needs"
        description="Purpose-built for technicians who work from the board up, not from a parts-swapping script."
      />

      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {FEATURES.map((feature) => (
          <li
            key={feature.title}
            className="group rounded-xl border border-line bg-surface p-6 shadow-card transition-colors hover:border-brand/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
              <FeatureIcon name={feature.icon} />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-ink">{feature.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{feature.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
