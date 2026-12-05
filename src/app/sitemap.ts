import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/public-config';
import { PUBLIC_ROUTES } from '@/data/site';

/** Public routes only — checkout and API paths are excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return PUBLIC_ROUTES.map((route) => ({
    url: absoluteUrl(route.path),
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority
  }));
}
