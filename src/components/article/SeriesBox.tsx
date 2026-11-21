import Link from 'next/link';
import { toBn } from '@/lib/bn';
import type { SeriesNav } from '@/lib/api/http';

/** "ধারাবাহিক" box on a post that belongs to a series: where you are, plus previous / next. */
export function SeriesBox({ nav, currentSlug }: { nav: SeriesNav; currentSlug: string }) {
  return (
    <aside className="c-series" data-section="post.series" aria-label="ধারাবাহিক">
      <div className="c-series__head">
        <span className="c-series__label">ধারাবাহিক</span>
        <Link href={`/series/${encodeURIComponent(nav.slug)}`} className="c-series__title">{nav.title}</Link>
        <span className="c-series__pos">{toBn(nav.position)} / {toBn(nav.total)}</span>
      </div>
      <ol className="c-series__list">
        {nav.posts.map((p) => (
          <li key={p.slug} className={p.slug === currentSlug ? 'is-current' : undefined}>
            {p.slug === currentSlug ? <span aria-current="page">{p.title}</span> : <Link href={`/post/${encodeURIComponent(p.slug)}`}>{p.title}</Link>}
          </li>
        ))}
      </ol>
      <div className="c-series__nav">
        {nav.previous ? <Link href={`/post/${encodeURIComponent(nav.previous.slug)}`}>← {nav.previous.title}</Link> : <span />}
        {nav.next ? <Link href={`/post/${encodeURIComponent(nav.next.slug)}`}>{nav.next.title} →</Link> : <span />}
      </div>
    </aside>
  );
}
