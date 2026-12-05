import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { privacyPolicy } from '@/content/legal/privacy';
import {
  breadcrumbSchema,
  buildMetadata,
  jsonLdGraph,
  serialiseJsonLd
} from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Privacy Policy',
  description:
    'How Schematics Board handles personal data for orders, licence keys and desktop device activations, including retention, sharing and your rights.',
  path: '/privacy-policy'
});

export default function PrivacyPolicyPage() {
  const graph = serialiseJsonLd(
    jsonLdGraph([
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Privacy Policy', path: '/privacy-policy' }
      ])
    ])
  );

  return (
    <>
      <LegalPageLayout document={privacyPolicy} breadcrumbLabel="Privacy Policy" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: graph }}
      />
    </>
  );
}
