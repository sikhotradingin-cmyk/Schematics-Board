import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { getPublicConfig } from '@/lib/public-config';
import {
  jsonLdGraph,
  organizationSchema,
  serialiseJsonLd,
  softwareApplicationSchema,
  websiteSchema
} from '@/lib/seo';

const { siteName, siteUrl } = getPublicConfig();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} — Hardware Diagnostics & Circuit Reference`,
    template: `%s | ${siteName}`
  },
  description:
    'Licensed desktop software for independent hardware technicians: board layout and bitmap viewing, circuit reference, diode and voltage measurement baselines, and component maps.',
  applicationName: siteName,
  category: 'technology',
  keywords: [
    'hardware diagnostics software',
    'board layout viewer',
    'circuit reference',
    'diode mode measurements',
    'component placement maps',
    'independent repair engineers'
  ],
  authors: [{ name: siteName, url: siteUrl }],
  creator: siteName,
  publisher: siteName,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName,
    locale: 'en_US',
    url: siteUrl,
    title: `${siteName} — Hardware Diagnostics & Circuit Reference`,
    description:
      'Board layout and bitmap viewing, circuit reference, and measurement baselines for independent repair engineers.'
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteName} — Hardware Diagnostics & Circuit Reference`,
    description:
      'Licensed desktop reference workspace for board-level repair and diagnostics.'
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1
    }
  },
  formatDetection: { telephone: false, email: false, address: false }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f8fb' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1220' }
  ],
  colorScheme: 'light'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  // Site-wide structured data: organisation, website and the software product.
  const graph = serialiseJsonLd(
    jsonLdGraph([organizationSchema(), websiteSchema(), softwareApplicationSchema()])
  );

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-deep focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        <Navbar />

        <main id="main-content" className="flex-1">
          {children}
        </main>

        <Footer />

        <script
          type="application/ld+json"
          // JSON-LD is generated from trusted local data, with `<` escaped.
          dangerouslySetInnerHTML={{ __html: graph }}
        />
      </body>
    </html>
  );
}
