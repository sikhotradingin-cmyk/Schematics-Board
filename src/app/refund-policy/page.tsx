import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { refundPolicy } from '@/content/legal/refund';
import {
  breadcrumbSchema,
  buildMetadata,
  jsonLdGraph,
  serialiseJsonLd
} from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Refund Policy',
  description:
    'Refund eligibility for Schematics Board licences: the 14-day window, activation conditions, how to request a refund, and how refunds are processed.',
  path: '/refund-policy'
});

export default function RefundPolicyPage() {
  const graph = serialiseJsonLd(
    jsonLdGraph([
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Refund Policy', path: '/refund-policy' }
      ])
    ])
  );

  return (
    <>
      <LegalPageLayout document={refundPolicy} breadcrumbLabel="Refund Policy" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: graph }}
      />
    </>
  );
}
