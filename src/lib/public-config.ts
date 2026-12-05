/**
 * Client-safe configuration.
 *
 * Only values prefixed with `NEXT_PUBLIC_` may live here. Anything imported
 * from this module can be read inside client components without risking
 * secret exposure. Server secrets live in `src/lib/config.ts`.
 */

export interface PublicConfig {
  siteUrl: string;
  siteName: string;
  downloadUrl: string | null;
  downloadSha256: string | null;
  appVersion: string;
  supportEmail: string;
  legalEntity: string;
}

const DEFAULT_SITE_URL = 'http://localhost:3000';

function readPublic(key: string): string {
  // Direct property access keeps the value replaceable at build time by Next.
  const map: Record<string, string | undefined> = {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_APP_DOWNLOAD_URL: process.env.NEXT_PUBLIC_APP_DOWNLOAD_URL,
    NEXT_PUBLIC_APP_DOWNLOAD_SHA256:
      process.env.NEXT_PUBLIC_APP_DOWNLOAD_SHA256,
    NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION,
    NEXT_PUBLIC_SUPPORT_EMAIL: process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
    NEXT_PUBLIC_LEGAL_ENTITY: process.env.NEXT_PUBLIC_LEGAL_ENTITY
  };

  return (map[key] ?? '').trim();
}

function normaliseUrl(value: string, fallback: string): string {
  if (!value) return fallback;
  try {
    const url = new URL(value);
    return url.origin + url.pathname.replace(/\/$/, '');
  } catch {
    return fallback;
  }
}

let cached: PublicConfig | null = null;

export function getPublicConfig(): PublicConfig {
  if (cached) return cached;

  const downloadUrl = readPublic('NEXT_PUBLIC_APP_DOWNLOAD_URL');

  cached = {
    siteUrl: normaliseUrl(readPublic('NEXT_PUBLIC_SITE_URL'), DEFAULT_SITE_URL),
    siteName: 'Schematics Board',
    // Only accept absolute http(s) URLs so the download button never points
    // somewhere broken or unsafe.
    downloadUrl:
      downloadUrl && /^https?:\/\//i.test(downloadUrl) ? downloadUrl : null,
    downloadSha256: readPublic('NEXT_PUBLIC_APP_DOWNLOAD_SHA256') || null,
    appVersion: readPublic('NEXT_PUBLIC_APP_VERSION') || '1.0.0',
    supportEmail:
      readPublic('NEXT_PUBLIC_SUPPORT_EMAIL') || 'support@schematicsboard.com',
    legalEntity: readPublic('NEXT_PUBLIC_LEGAL_ENTITY') || 'Schematics Board'
  };

  return cached;
}

/** Absolute URL helper used by metadata, sitemap and JSON-LD. */
export function absoluteUrl(path = '/'): string {
  const { siteUrl } = getPublicConfig();
  if (!path || path === '/') return siteUrl;
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}
