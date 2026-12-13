import { notFound } from 'next/navigation';
import { getStaticPageFromApi } from '@/lib/api/http';
import { pageMetadata, plain } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getStaticPageFromApi(safe(slug));
  if (!p) return { title: 'পাতা — মুক্ত অক্ষর', robots: { index: false } };
  return pageMetadata({ title: `${p.title} — মুক্ত অক্ষর`, description: plain(p.bodyHtml), path: `/page/${encodeURIComponent(safe(slug))}` });
}

function safe(s: string) { try { return decodeURIComponent(s); } catch { return s; } }

/** About, terms, privacy... written by the admins (HTML is sanitised on the server). */
export default async function StaticPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getStaticPageFromApi(safe(slug));
  if (!page) notFound();
  return (
    <div className="p-static" data-section="static.page">
      <div className="l-wrap l-wrap--read">
        <h1 className="p-static__title">{page.title}</h1>
        <div className="p-static__body" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />
      </div>
    </div>
  );
}
