/**
 * Site-wide constants: navigation, footer groups and legal route map.
 * Imported by both server and client components, so it must stay dependency
 * free and contain no secrets.
 */

export interface NavItem {
  label: string;
  href: string;
  /** Short description used in the mobile drawer. */
  description?: string;
}

export const PRIMARY_NAV: NavItem[] = [
  {
    label: 'Overview',
    href: '/',
    description: 'What Schematics Board provides to repair engineers'
  },
  {
    label: 'Pricing',
    href: '/pricing',
    description: 'Compare the 6-month and lifetime plans'
  },
  {
    label: 'Download',
    href: '/download',
    description: 'Get the desktop application and activate it'
  }
];

export const LEGAL_NAV: NavItem[] = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions' },
  { label: 'Refund Policy', href: '/refund-policy' }
];

export interface FooterGroup {
  title: string;
  links: NavItem[];
}

export const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: 'Product',
    links: [
      { label: 'Overview', href: '/' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Download & Activation', href: '/download' }
    ]
  },
  {
    title: 'Legal',
    links: LEGAL_NAV
  }
];

/** Order of routes used by the sitemap and breadcrumbs. */
export const PUBLIC_ROUTES: { path: string; priority: number; changeFrequency: 'weekly' | 'monthly' | 'yearly' }[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/pricing', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/download', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/privacy-policy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/terms-and-conditions', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/refund-policy', priority: 0.3, changeFrequency: 'yearly' }
];

/** Copy version surfaced on legal pages. Update when the documents change. */
export const LEGAL_LAST_UPDATED = '4 December 2025';

export const BRAND_STATEMENT =
  'Licensed hardware diagnostics and circuit reference software for independent repair engineers.';
