import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/** Public pages are open to crawlers; the writing / admin areas, the API and search results are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/write', '/panel', '/settings', '/notifications', '/advertiser', '/api/', '/search'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL
  };
}
