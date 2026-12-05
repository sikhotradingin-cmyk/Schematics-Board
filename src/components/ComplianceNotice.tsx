import { Container } from '@/components/ui/Section';

const POINTS = [
  {
    title: 'Diagnostic reference, not a shortcut',
    text: 'Every feature supports legitimate fault-finding: reading rails, comparing measurements, identifying components and following reference diagrams.'
  },
  {
    title: 'You own your repair work',
    text: 'The licence covers your own commercial repair activity, including paid customer jobs. The reference material itself is never transferred to you.'
  },
  {
    title: 'Verify before you act',
    text: 'Baselines come from healthy boards, but revisions and batch differences are real. Always confirm against the specific board on your bench.'
  },
  {
    title: 'Respect manufacturer rights',
    text: 'The software does not authorise circumventing locks, security features or intellectual property of any hardware manufacturer.'
  }
];

/**
 * Legitimacy and acceptable-use statement. Rendered in a dark band so it reads
 * as a policy statement rather than a marketing claim.
 */
export function ComplianceNotice() {
  return (
    <div className="bg-deep py-16 text-white sm:py-20">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <span className="text-xs font-semibold uppercase tracking-caps text-accent">
              Responsible use
            </span>
            <h2 className="mt-3 text-2xl font-semibold leading-tight sm:text-3xl">
              A professional tool with clear boundaries
            </h2>
            <p className="mt-4 text-sm leading-7 text-deep-muted">
              Schematics Board is sold as licensed diagnostic software for
              independent repair engineers. Using it responsibly keeps your
              workshop credible and keeps the reference library sustainable.
            </p>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2">
            {POINTS.map((point) => (
              <li
                key={point.title}
                className="rounded-lg border border-white/10 bg-white/[0.035] p-5"
              >
                <div className="flex items-start gap-2.5">
                  <svg
                    viewBox="0 0 24 24"
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {point.title}
                    </h3>
                    <p className="mt-1.5 text-[0.82rem] leading-6 text-deep-muted">
                      {point.text}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </div>
  );
}
