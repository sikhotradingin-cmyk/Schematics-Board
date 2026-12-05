import type { FaqItem } from '@/data/faq';
import { SectionHeading } from '@/components/ui/Section';

interface FaqListProps {
  items: FaqItem[];
  title?: string;
  description?: string;
  eyebrow?: string;
  headingId?: string;
}

/**
 * Accessible disclosure list built on native `<details>`, so it works without
 * JavaScript and is indexable by search engines.
 */
export function FaqList({
  items,
  title = 'Frequently asked questions',
  description = 'Straight answers about licensing, activation and what the software includes.',
  eyebrow = 'Questions',
  headingId = 'faq-heading'
}: FaqListProps) {
  return (
    <div>
      <SectionHeading
        id={headingId}
        eyebrow={eyebrow}
        title={title}
        description={description}
      />

      <div className="mt-10 divide-y divide-line rounded-xl border border-line bg-surface shadow-card">
        {items.map((item) => (
          <details key={item.question} className="group px-5 py-4 sm:px-6">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-sm font-semibold text-ink">
              <span className="leading-6">{item.question}</span>
              <svg
                viewBox="0 0 24 24"
                className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-45"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </summary>
            <p className="mt-3 max-w-prose text-sm leading-7 text-muted">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </div>
  );
}
