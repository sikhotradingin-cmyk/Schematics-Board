import type { Metadata } from 'next';
import Link from 'next/link';
import { PricingCard } from '@/components/PricingCard';
import { FaqList } from '@/components/FaqList';
import { CtaBand } from '@/components/CtaBand';
import { Container, Section, SectionHeading } from '@/components/ui/Section';
import { PRICING_FAQ } from '@/data/faq';
import { PLANS } from '@/data/plans';
import { getPlanPrice, isInrPricingEnabled } from '@/data/currencies';
import {
  breadcrumbSchema,
  buildMetadata,
  faqSchema,
  jsonLdGraph,
  serialiseJsonLd
} from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Pricing — 6-Month and Lifetime Licences',
  description:
    'Choose 6-month access for $20 or a lifetime licence for $200. One-time payment, no automatic renewal, and up to three device activations.',
  path: '/pricing'
});

const COMPARISON_ROWS: { label: string; six: string; lifetime: string }[] = [
  { label: 'Price (one-time)', six: '$20', lifetime: '$200' },
  { label: 'Validity', six: '180 days', lifetime: 'No expiry' },
  { label: 'Device activations', six: '2 devices', lifetime: '3 devices' },
  { label: 'Full reference library', six: 'Included', lifetime: 'Included' },
  { label: 'Measurement baselines', six: 'Included', lifetime: 'Included' },
  { label: 'Catalogue updates', six: 'During your period', lifetime: 'Continuous' },
  { label: 'Support', six: 'Email, 1 business day', lifetime: 'Priority' },
  { label: 'Automatic renewal', six: 'None', lifetime: 'None' }
];

export default function PricingPage() {
  const graph = serialiseJsonLd(
    jsonLdGraph([
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Pricing', path: '/pricing' }
      ]),
      faqSchema(PRICING_FAQ)
    ])
  );

  return (
    <>
      <div className="border-b border-line bg-surface">
        <Container className="py-14 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:text-brand-strong">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-ink">
                Pricing
              </li>
            </ol>
          </nav>

          <div className="mt-6">
            <SectionHeading
              as="h1"
              eyebrow="Plans"
              title="One tool, two straightforward plans"
              description="Every plan unlocks the complete reference workspace. The only differences are how long the licence lasts and how many devices you can activate."
            />
          </div>
        </Container>
      </div>

      <Section aria-labelledby="plans-heading">
        <h2 id="plans-heading" className="sr-only">
          Available plans
        </h2>

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          {PLANS.map((plan) => {
            const primary = getPlanPrice(plan.code, 'USD');
            const inr = isInrPricingEnabled()
              ? getPlanPrice(plan.code, 'INR')
              : null;

            return (
              <PricingCard
                key={plan.code}
                plan={plan}
                priceDisplay={primary.display}
                priceCurrency={primary.currency}
                alternatePrice={
                  inr ? { currency: inr.currency, display: inr.display } : undefined
                }
              />
            );
          })}
        </div>

        <p className="mt-8 text-xs leading-6 text-muted">
          {isInrPricingEnabled()
            ? 'Choose the currency at checkout. Regional prices are charged through the regional gateway; the final amount is confirmed on the payment page.'
            : 'Prices are shown in US dollars. Your bank may apply currency conversion.'}{' '}
          Nothing renews automatically and no card is stored for future charges.
        </p>
      </Section>

      <Section
        aria-labelledby="comparison-heading"
        className="border-y border-line bg-surface-raised"
      >
        <SectionHeading
          id="comparison-heading"
          eyebrow="Compare"
          title="Side-by-side plan details"
          description="The same reference library either way — choose based on how long you plan to keep the tool on your bench."
        />

        <div className="mt-10 overflow-x-auto rounded-xl border border-line bg-surface shadow-card">
          <table className="w-full min-w-[36rem] border-collapse text-sm">
            <caption className="sr-only">
              Feature comparison between the 6-month and lifetime plans
            </caption>
            <thead>
              <tr className="border-b border-line text-left">
                <th scope="col" className="px-5 py-4 font-semibold text-ink">
                  Feature
                </th>
                <th scope="col" className="px-5 py-4 font-semibold text-ink">
                  6-Month · {getPlanPrice('SIX_MONTH', 'USD').display}
                </th>
                <th scope="col" className="px-5 py-4 font-semibold text-brand-strong">
                  Lifetime · {getPlanPrice('LIFETIME', 'USD').display}
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label} className="border-b border-line last:border-0">
                  <th scope="row" className="px-5 py-3.5 text-left font-medium text-muted">
                    {row.label}
                  </th>
                  <td className="px-5 py-3.5 text-ink">{row.six}</td>
                  <td className="bg-brand-soft/30 px-5 py-3.5 font-medium text-ink">
                    {row.lifetime}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section aria-labelledby="pricing-faq-heading">
        <FaqList
          items={PRICING_FAQ}
          headingId="pricing-faq-heading"
          eyebrow="Billing questions"
          title="Payment and licensing questions"
          description="How checkout, keys and activation work in practice."
        />
      </Section>

      <CtaBand
        title="Not sure which plan fits?"
        description="Start with the 6-month licence. If you decide to keep the tool, we will credit the remaining value towards the lifetime plan."
        includeDownload={false}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: graph }}
      />
    </>
  );
}
