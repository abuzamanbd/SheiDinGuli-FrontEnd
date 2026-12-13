import type { MetadataRoute } from 'next';
import { API_BASE_URL } from '@/lib/auth/config';
import { abs, postPath } from '@/lib/seo';

interface Entry { slug: string; lastModifiedUtc: string | null }
interface Sitemap { posts: Entry[]; authors: Entry[]; categories: Entry[]; series: Entry[]; pages: Entry[] }

export const revalidate = 600;

/** Every public address, built from the slugs the API lists. Falls back to just the home page when the API is down. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home: MetadataRoute.Sitemap = [{ url: abs('/'), changeFrequency: 'hourly', priority: 1 }, { url: abs('/advertise'), changeFrequency: 'monthly', priority: 0.4 }];
  let data: Sitemap | null = null;
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/sitemap`, { next: { revalidate: 600 } });
    if (res.ok) data = (await res.json()) as Sitemap;
  } catch { /* API unreachable */ }
  if (!data) return home;
  const e = (list: Entry[], path: (s: string) => string, freq: 'daily' | 'weekly' | 'monthly', priority: number): MetadataRoute.Sitemap =>
    list.map((x) => ({ url: abs(path(x.slug)), lastModified: x.lastModifiedUtc ?? undefined, changeFrequency: freq, priority }));
  return [
    ...home,
    ...e(data.posts, postPath, 'weekly', 0.8),
    ...e(data.categories, (s) => `/category/${encodeURIComponent(s)}`, 'daily', 0.6),
    ...e(data.authors, (s) => `/author/${encodeURIComponent(s)}`, 'daily', 0.5),
    ...e(data.series, (s) => `/series/${encodeURIComponent(s)}`, 'weekly', 0.5),
    ...e(data.pages, (s) => `/page/${encodeURIComponent(s)}`, 'monthly', 0.3)
  ];
}
