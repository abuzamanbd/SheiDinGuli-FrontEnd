import type { Metadata } from 'next';

/** The public address of the site (no trailing slash). Set NEXT_PUBLIC_SITE_URL in production. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
export const SITE_NAME = 'মুক্ত অক্ষর';

/** Makes a path or a /media/... URL absolute, for canonical links, share previews and the sitemap. */
export const abs = (path: string) => (/^https?:\/\//i.test(path) ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`);

/** Plain text of at most n characters for a description (tags and extra spaces removed). */
export function plain(text: string | null | undefined, n = 160): string {
  const t = (text ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`;
}

interface PageSeo { title: string; description?: string; path: string; image?: string | null; type?: 'website' | 'article' | 'profile'; publishedTime?: string; modifiedTime?: string; authors?: string[]; noindex?: boolean }

/** Title, description, canonical, Open Graph and Twitter tags for one public page. */
export function pageMetadata(s: PageSeo): Metadata {
  const url = abs(s.path);
  const images = s.image ? [{ url: abs(s.image) }] : undefined;
  return {
    title: s.title,
    description: s.description,
    alternates: { canonical: url },
    robots: s.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: s.title, description: s.description, url, siteName: SITE_NAME, locale: 'bn_BD', type: s.type ?? 'website', images,
      ...(s.type === 'article' ? { publishedTime: s.publishedTime, modifiedTime: s.modifiedTime, authors: s.authors } : {})
    },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: s.title, description: s.description, images: images?.map((i) => i.url) }
  };
}

/** The path of a page in the URL form the site uses (Bengali slugs stay encoded). */
export const postPath = (slug: string) => `/post/${encodeURIComponent(slug)}`;
