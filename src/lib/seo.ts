/**
 * SEO helpers.
 *
 * Centralises metadata construction and JSON-LD graph building so every page
 * inherits consistent titles, canonicals, OpenGraph tags and structured data.
 */

import type { Metadata } from 'next';
import { absoluteUrl, getPublicConfig } from '@/lib/public-config';
import { PLANS } from '@/data/plans';

export interface PageSeoInput {
  title: string;
  description: string;
  path: string;
  /** Set true for thin or duplicate pages that should not be indexed. */
  noIndex?: boolean;
  /** Additional keywords are omitted — meta keywords are obsolete. */
  ogType?: 'website' | 'article';
}

export function buildMetadata(input: PageSeoInput): Metadata {
  const { siteName, siteUrl } = getPublicConfig();
  const canonical = absoluteUrl(input.path);
  const fullTitle = `${input.title} | ${siteName}`;

  return {
    title: fullTitle,
    description: input.description,
    alternates: { canonical },
    robots: input.noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1
          }
        },
    openGraph: {
      type: input.ogType ?? 'website',
      title: fullTitle,
      description: input.description,
      url: canonical,
      siteName,
      locale: 'en_US'
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: input.description
    },
    metadataBase: new URL(siteUrl)
  };
}

/** JSON-LD node helper — keeps the graph readable. */
export interface JsonLdNode {
  '@type': string;
  [key: string]: unknown;
}

export function organizationSchema(): JsonLdNode {
  const { siteName, siteUrl, supportEmail } = getPublicConfig();
  return {
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: siteName,
    url: siteUrl,
    email: supportEmail,
    description:
      'Licensed hardware diagnostics and circuit reference software for independent repair engineers.',
    areaServed: 'Worldwide'
  };
}

export function websiteSchema(): JsonLdNode {
  const { siteName, siteUrl } = getPublicConfig();
  return {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: siteName,
    url: siteUrl,
    inLanguage: 'en',
    publisher: { '@id': `${siteUrl}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/download?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };
}

/** SoftwareApplication with one Offer per plan. */
export function softwareApplicationSchema(): JsonLdNode {
  const { siteName, siteUrl } = getPublicConfig();
  return {
    '@type': 'SoftwareApplication',
    '@id': `${siteUrl}/#software`,
    name: siteName,
    applicationCategory: 'UtilitiesApplication',
    applicationSubCategory: 'Hardware diagnostics and circuit reference',
    operatingSystem: 'Windows, macOS',
    url: siteUrl,
    description:
      'Licensed desktop workspace for board layout reference, schematic review, diode and voltage measurement baselines, and independent repair diagnostics.',
    featureList: [
      'Schematic and board layout viewer',
      'Motherboard diagram and bitmap reference',
      'Diode mode and voltage measurement baselines',
      'Component placement and connector maps'
    ],
    offers: PLANS.map((plan) => ({
      '@type': 'Offer',
      name: plan.name,
      price: plan.price.toFixed(2),
      priceCurrency: plan.currency,
      url: absoluteUrl('/pricing'),
      availability: 'https://schema.org/InStock',
      description:
        plan.validityDays === null
          ? 'One-time payment, licence never expires.'
          : `One-time payment covering ${plan.periodLabel}.`,
      category: plan.validityDays === null ? 'Lifetime subscription' : 'Subscription'
    })),
    publisher: { '@id': `${siteUrl}/#organization` }
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbSchema(items: BreadcrumbItem[]): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path)
    }))
  };
}

export function faqSchema(items: { question: string; answer: string }[]): JsonLdNode {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer
      }
    }))
  };
}

/** Wraps nodes in a single `@context` graph for one script tag. */
export function jsonLdGraph(nodes: JsonLdNode[]): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': nodes
  });
}

/** Serialises JSON-LD safely for inline script injection. */
export function serialiseJsonLd(graph: string): string {
  return graph.replace(/</g, '\\u003c');
}
