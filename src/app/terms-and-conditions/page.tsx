import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { termsAndConditions } from '@/content/legal/terms';
import {
  breadcrumbSchema,
  buildMetadata,
  jsonLdGraph,
  serialiseJsonLd
} from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Terms & Conditions',
  description:
    'Licence grant, permitted use, activation limits, pricing, warranty position and dispute terms for the Schematics Board desktop application.',
  path: '/terms-and-conditions'
});

export default function TermsPage() {
  const graph = serialiseJsonLd(
    jsonLdGraph([
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Terms & Conditions', path: '/terms-and-conditions' }
      ])
    ])
  );

  return (
    <>
      <LegalPageLayout
        document={termsAndConditions}
        breadcrumbLabel="Terms & Conditions"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: graph }}
      />
    </>
  );
}
