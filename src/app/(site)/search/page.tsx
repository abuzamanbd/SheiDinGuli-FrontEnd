import { searchPostsFromApi } from '@/lib/api/http';
import { PostCard } from '@/components/cards/Cards';
import { toBn } from '@/lib/bn';

export const metadata = { title: 'খুঁজুন — মুক্ত অক্ষর', robots: { index: false, follow: true } };

/** Search over title, excerpt, author and tags. A plain GET form, so it works without JavaScript and can be shared as a link. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const query = q.trim().slice(0, 80);
  const posts = query.length >= 2 ? await searchPostsFromApi(query) : null;

  return (
    <div className="p-category" data-section="search.page">
      <div className="l-wrap">
        <header className="p-category__head">
          <h1 className="p-category__title">খুঁজুন</h1>
          <form action="/search" method="get" className="p-search__form" role="search">
            <input type="search" name="q" defaultValue={query} placeholder="লেখার নাম, লেখক বা ট্যাগ লিখুন…" aria-label="খুঁজুন" autoFocus />
            <button type="submit" className="c-btn">খুঁজুন</button>
          </form>
        </header>
        {query.length < 2 ? <p className="p-category__empty">কমপক্ষে ২টি অক্ষর লিখে খুঁজুন।</p>
          : posts === null ? <p className="p-category__empty">এই মুহূর্তে খোঁজা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।</p>
          : posts.length === 0 ? <p className="p-category__empty">“{query}” নিয়ে কোনো লেখা পাওয়া যায়নি।</p>
          : (<>
            <p className="p-search__count">{toBn(posts.length)}টি লেখা পাওয়া গেছে</p>
            <div className="s-grid">{posts.map((p) => <PostCard key={p.id} post={p} />)}</div>
          </>)}
      </div>
    </div>
  );
}
