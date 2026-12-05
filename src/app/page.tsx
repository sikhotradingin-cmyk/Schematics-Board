import type { Metadata } from 'next';
import { Hero } from '@/components/Hero';
import { WorkflowSteps } from '@/components/WorkflowSteps';
import { FeatureGrid } from '@/components/FeatureGrid';
import { HardwareCategories } from '@/components/HardwareCategories';
import { ComplianceNotice } from '@/components/ComplianceNotice';
import { FaqList } from '@/components/FaqList';
import { CtaBand } from '@/components/CtaBand';
import { Section } from '@/components/ui/Section';
import { GENERAL_FAQ } from '@/data/faq';
import { CATEGORY_STATS } from '@/data/hardware-categories';
import { buildMetadata, faqSchema, jsonLdGraph, serialiseJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Hardware Diagnostics & Circuit Reference',
  description:
    'Licensed desktop workspace for independent repair engineers: board layout and bitmap viewing, circuit reference, diode and voltage measurement baselines, and component maps.',
  path: '/'
});

export default function HomePage() {
  const faqGraph = serialiseJsonLd(jsonLdGraph([faqSchema(GENERAL_FAQ)]));

  return (
    <>
      <Hero />

      {/* Coverage statistics band */}
      <section aria-label="Library coverage" className="border-b border-line bg-surface py-8">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-6 px-5 sm:px-6 lg:grid-cols-4 lg:px-8">
          {CATEGORY_STATS.map((stat) => (
            <div key={stat.label} className="text-center lg:text-left">
              <p className="text-2xl font-semibold tracking-tight text-ink sb-tabular">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-caps text-muted">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Section id="workflow" aria-labelledby="workflow-heading">
        <WorkflowSteps />
      </Section>

      <Section
        id="features"
        aria-labelledby="features-heading"
        className="border-y border-line bg-surface-raised"
      >
        <FeatureGrid />
      </Section>

      <Section id="coverage" aria-labelledby="categories-heading">
        <HardwareCategories />
      </Section>

      <ComplianceNotice />

      <Section id="faq" aria-labelledby="faq-heading">
        <FaqList items={GENERAL_FAQ} />
      </Section>

      <CtaBand />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqGraph }}
      />
    </>
  );
}
