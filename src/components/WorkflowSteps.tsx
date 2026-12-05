import { SectionHeading } from '@/components/ui/Section';

export interface WorkflowStep {
  title: string;
  description: string;
  detail: string;
}

const STEPS: WorkflowStep[] = [
  {
    title: 'Download the application',
    description: 'Get the desktop build for Windows or macOS.',
    detail:
      'Use the download page to grab the current installer. No account is required to download.'
  },
  {
    title: 'Choose a plan and pay',
    description: 'Select 6-month or lifetime access.',
    detail:
      'Checkout runs through our payment gateway. Prices are fixed at $20 and $200 — nothing renews automatically.'
  },
  {
    title: 'Receive your licence key',
    description: 'Your key appears immediately after payment.',
    detail:
      'The confirmation page shows the key once, and the same key is emailed to the address you used at checkout.'
  },
  {
    title: 'Activate and start working',
    description: 'Paste the key into the application.',
    detail:
      'The app verifies the key, binds the device and unlocks the reference workspace. Re-checks happen silently in the background.'
  }
];

/** Four-step overview used on the home page. */
export function WorkflowSteps({ headingId = 'workflow-heading' }: { headingId?: string }) {
  return (
    <div>
      <SectionHeading
        id={headingId}
        eyebrow="How it works"
        title="From download to activated in four steps"
        description="No sales call, no onboarding queue. The licence service handles the whole flow automatically."
      />

      <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="relative flex flex-col rounded-xl border border-line bg-surface p-6 shadow-card"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-deep font-mono text-sm font-semibold text-accent">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="text-sm font-semibold leading-snug text-ink">
                {step.title}
              </h3>
            </div>
            <p className="mt-4 text-sm font-medium text-ink">{step.description}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{step.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
