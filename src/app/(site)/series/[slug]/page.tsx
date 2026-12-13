import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSeriesFromApi } from '@/lib/api/http';
import { formatDateBn, toBn } from '@/lib/bn';
import { pageMetadata, plain } from '@/lib/seo';

function safe(s: string) { try { return decodeURIComponent(s); } catch { return s; } }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = await getSeriesFromApi(safe((await params).slug));
  if (!s) return { title: 'ধারাবাহিক — মুক্ত অক্ষর', robots: { index: false } };
  return pageMetadata({ title: `${s.title} — ধারাবাহিক | মুক্ত অক্ষর`, description: plain(s.description) || `${s.authorName}-এর ধারাবাহিক ${s.title}।`, path: `/series/${encodeURIComponent(s.slug)}` });
}

/** All posts of a series in reading order. */
export default async function SeriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = await getSeriesFromApi(safe((await params).slug));
  if (!s) notFound();
  return (
    <div className="p-series" data-section="series.page">
      <div className="l-wrap l-wrap--read">
        <span className="c-badge c-badge--solid">ধারাবাহিক</span>
        <h1 className="p-series__title">{s.title}</h1>
        <p className="p-series__by"><Link href={`/author/${s.authorUsername}`}>{s.authorName}</Link> · {toBn(s.posts.length)}টি পর্ব</p>
        {s.description && <p className="p-series__desc">{s.description}</p>}
        {s.posts.length === 0 && <p className="c-comments__empty">এখনো কোনো পর্ব প্রকাশিত হয়নি।</p>}
        <ol className="p-series__list">
          {s.posts.map((p, i) => (
            <li key={p.slug}><span className="p-series__n">{toBn(i + 1)}</span><Link href={`/post/${encodeURIComponent(p.slug)}`}>{p.title}</Link><small>{formatDateBn(p.publishedAtUtc)}</small></li>
          ))}
        </ol>
      </div>
    </div>
  );
}
