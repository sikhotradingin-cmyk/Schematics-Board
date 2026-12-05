import type { Metadata } from 'next';
import Link from 'next/link';
import { DownloadButton } from '@/components/DownloadButton';
import { ButtonLink } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Container, Panel, Section, SectionHeading } from '@/components/ui/Section';
import { getPublicConfig } from '@/lib/public-config';
import {
  breadcrumbSchema,
  buildMetadata,
  jsonLdGraph,
  serialiseJsonLd
} from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Download & Activation Guide',
  description:
    'Download the Schematics Board desktop application, purchase a licence key, and activate the reference workspace on Windows or macOS.',
  path: '/download'
});

const STEPS = [
  {
    title: 'Download the installer',
    body: 'Use the download button on this page to save the current build for your platform. The file name includes the version number so you can confirm you have the latest release.'
  },
  {
    title: 'Purchase a licence key',
    body: 'Open the pricing page, choose the 6-month or lifetime plan, and complete checkout. Your key is displayed on the confirmation page and emailed to the address you enter.'
  },
  {
    title: 'Enter the key in the application',
    body: 'Launch the app and open the activation screen. Paste your key — the hyphen groups are optional — and confirm. The app validates the key, binds the device and unlocks the workspace.'
  },
  {
    title: 'Start working',
    body: 'The application caches a short-lived entitlement so it keeps running if your connection drops. It re-verifies silently in the background when you are online again.'
  }
];

const REQUIREMENTS = [
  { label: 'Operating system', value: 'Windows 10/11 (64-bit) · macOS 12 or newer' },
  { label: 'Memory', value: '8 GB RAM minimum, 16 GB recommended for large bitmaps' },
  { label: 'Disk', value: '2 GB free for the application and cached reference data' },
  { label: 'Display', value: '1440 × 900 or larger recommended for board viewing' },
  { label: 'Network', value: 'Required for activation and periodic verification' }
];

const ACTIVATION_ERRORS = [
  {
    code: 'INVALID_LICENSE_KEY',
    meaning: 'The key is malformed or a character is wrong.',
    fix: 'Re-copy the key from your confirmation email. Hyphens are optional; mixed case is fine.'
  },
  {
    code: 'LICENSE_EXPIRED',
    meaning: 'A 6-month licence has passed its validity date and grace period.',
    fix: 'Purchase a new plan on the pricing page, then enter the new key.'
  },
  {
    code: 'DEVICE_LIMIT_REACHED',
    meaning: 'The plan already has its maximum number of active devices.',
    fix: 'Use the app on an already-activated device, or contact support to move an activation.'
  },
  {
    code: 'LICENSE_REVOKED',
    meaning: 'The licence was cancelled, for example after a refund or chargeback.',
    fix: 'Contact support with your order reference if you believe this is incorrect.'
  }
];

export default function DownloadPage() {
  const { appVersion } = getPublicConfig();

  const graph = serialiseJsonLd(
    jsonLdGraph([
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Download', path: '/download' }
      ])
    ])
  );

  return (
    <>
      <div className="border-b border-line bg-deep text-white">
        <Container className="py-14 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-deep-muted">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-white">
                Download
              </li>
            </ol>
          </nav>

          <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
            <div>
              <Badge tone="onDark">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                Version {appVersion}
              </Badge>
              <h1 className="mt-5 text-3xl font-semibold leading-tight sm:text-4xl">
                Download the desktop application
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-deep-muted sm:text-base">
                Install the reference workspace, purchase a licence key, and
                activate it in under a minute. The installer is the same build
                for every plan — your key decides what unlocks.
              </p>
              <div className="mt-8">
                <DownloadButton variant="inverse" size="lg" showPendingHint={false} />
              </div>
            </div>

            <aside className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
              <h2 className="text-sm font-semibold text-white">Before you install</h2>
              <ul className="mt-3 space-y-2 text-[0.82rem] leading-6 text-deep-muted">
                <li className="flex gap-2">
                  <span aria-hidden="true" className="text-accent">›</span>
                  A licence key is required to unlock the workspace after the trial
                  screen.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="text-accent">›</span>
                  Keep your order confirmation — it contains the key and order
                  reference.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="text-accent">›</span>
                  Install from a location you control. Administrator rights may be
                  required on Windows.
                </li>
              </ul>
              <ButtonLink
                href="/pricing"
                variant="inverse"
                size="sm"
                className="mt-5 w-full"
              >
                Buy a licence key
              </ButtonLink>
            </aside>
          </div>
        </Container>
      </div>

      <Section aria-labelledby="activation-steps-heading">
        <SectionHeading
          id="activation-steps-heading"
          eyebrow="Activation guide"
          title="From download to unlocked in four steps"
          description="Follow these in order the first time. After activation you will not need to repeat them."
        />

        <ol className="mt-10 grid gap-4 sm:grid-cols-2">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-xl border border-line bg-surface p-6 shadow-card"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-deep font-mono text-xs font-semibold text-accent">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="text-sm font-semibold text-ink">{step.title}</h3>
              </div>
              <p className="mt-3 text-sm leading-7 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        aria-labelledby="requirements-heading"
        className="border-y border-line bg-surface-raised"
      >
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading
              id="requirements-heading"
              eyebrow="System requirements"
              title="What the application needs"
              description="Board bitmaps and layered layouts are memory intensive. These are the minimums we test against."
            />
            <dl className="mt-8 divide-y divide-line rounded-xl border border-line bg-surface">
              {REQUIREMENTS.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <dt className="text-xs font-semibold uppercase tracking-caps text-muted">
                    {item.label}
                  </dt>
                  <dd className="text-sm text-ink sm:text-right">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <SectionHeading
              id="troubleshooting-heading"
              eyebrow="Troubleshooting"
              title="If activation does not succeed"
              description="The application shows a stable error code. Here is what each one means and how to resolve it."
            />
            <ul className="mt-8 space-y-3">
              {ACTIVATION_ERRORS.map((error) => (
                <Panel key={error.code} as="li" className="!p-5">
                  <code className="font-mono text-xs font-semibold text-brand-strong">
                    {error.code}
                  </code>
                  <p className="mt-2 text-sm leading-6 text-ink">{error.meaning}</p>
                  <p className="mt-1.5 text-sm leading-6 text-muted">
                    <span className="font-medium text-ink">Fix: </span>
                    {error.fix}
                  </p>
                </Panel>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section aria-labelledby="download-faq-heading">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <SectionHeading
            id="download-faq-heading"
            eyebrow="Common questions"
            title="Download and installation"
            description="Short answers to the questions that come up most before the first activation."
          />

          <div className="divide-y divide-line rounded-xl border border-line bg-surface shadow-card">
            {[
              {
                q: 'Which file should I download?',
                a: 'Use the download button at the top of this page. It always points to the current build for your operating system. The version label is shown beside the button.'
              },
              {
                q: 'Can I install on more than one computer?',
                a: 'You can install on as many machines as you like, but activation is limited by your plan: two devices for the 6-month plan and three for lifetime.'
              },
              {
                q: 'What happens if I reinstall my operating system?',
                a: 'The activation is tied to a device fingerprint. Reinstalling usually keeps the same fingerprint, so the app reactivates automatically. If it does not, contact support and we will reset the slot.'
              },
              {
                q: 'Do I need to be online while working?',
                a: 'Only for activation and periodic verification. The application caches a short-lived entitlement so you can keep working through brief outages.'
              },
              {
                q: 'How do I update the application?',
                a: 'Download the newer build from this page and install it over the existing version. Your activation carries over and does not consume an extra device slot.'
              }
            ].map((item) => (
              <details key={item.q} className="px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink">
                  {item.q}
                  <span aria-hidden="true" className="text-muted">
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-7 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: graph }}
      />
    </>
  );
}
