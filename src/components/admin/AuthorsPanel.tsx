'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { timeAgoBn, toBn } from '@/lib/bn';

interface Author { username: string; displayName: string; posts: number; followers: number; joinedAtUtc: string }
interface Follower { username: string; displayName: string; followedAtUtc: string }

/** Authors with their post and follower counts. "অনুসারী দেখুন" lists exactly who follows an author. */
export function AuthorsPanel() {
  const [items, setItems] = useState<Author[] | null>(null);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<{ author: Author; list: Follower[] | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await bff<{ items: Author[]; total: number }>('GET', `admin/authors?page=${page}&pageSize=20&search=${encodeURIComponent(search)}`);
    if (r.ok && r.data) { setItems(r.data.items); setTotal(r.data.total); setError(null); } else { setItems([]); setError(r.message); }
  }, [page, search]);
  useEffect(() => { const t = setTimeout(() => void load(), 250); return () => clearTimeout(t); }, [load]);

  async function open(a: Author) {
    setSel({ author: a, list: null });
    const r = await bff<Follower[]>('GET', `admin/authors/${encodeURIComponent(a.username)}/followers`);
    setSel({ author: a, list: r.data ?? [] });
    if (!r.ok) setError(r.message);
  }

  const pages = Math.max(1, Math.ceil(total / 20));
  return (
    <section className="c-catalog" data-section="admin.authors">
      <div className="c-catalog__head"><h2>লেখক ও অনুসারী</h2></div>
      {error && <p className="c-catalog__msg is-err" role="alert">{error}</p>}
      <div className="c-pubposts__search"><input type="search" placeholder="নাম বা ইউজারনেম লিখুন…" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} aria-label="লেখক খুঁজুন" /></div>
      {items === null && <p>লোড হচ্ছে…</p>}
      {items?.length === 0 && <p className="c-comments__empty">কোনো লেখক পাওয়া যায়নি।</p>}
      <ul className="c-catalog__list">
        {items?.map((a) => (
          <li key={a.username} className={`c-catalog__row${sel?.author.username === a.username ? ' is-sel' : ''}`}>
            <div className="c-catalog__name"><b><Link href={`/author/${a.username}`}>{a.displayName}</Link></b><small>@{a.username} · {toBn(a.posts)}টি লেখা · {toBn(a.followers)} জন অনুসারী</small></div>
            <div className="c-catalog__btns"><button type="button" className="c-btn c-btn--ghost" onClick={() => open(a)} disabled={a.followers === 0}>অনুসারী দেখুন</button></div>
          </li>
        ))}
      </ul>
      {pages > 1 && <div className="c-pubposts__pager"><button type="button" className="c-btn c-btn--ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← আগের</button><span>{toBn(page)} / {toBn(pages)}</span><button type="button" className="c-btn c-btn--ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>পরের →</button></div>}

      {sel && (
        <div className="c-catalog__form" style={{ marginTop: 16 }}>
          <strong>{sel.author.displayName}-এর অনুসারী</strong>
          {sel.list === null ? <small>লোড হচ্ছে…</small> : sel.list.length === 0 ? <small>কোনো অনুসারী নেই।</small> : (
            <ul className="c-catalog__list">{sel.list.map((f) => <li key={f.username} className="c-catalog__row"><div className="c-catalog__name"><b>{f.displayName}</b><small>@{f.username} · {timeAgoBn(f.followedAtUtc)} থেকে</small></div></li>)}</ul>
          )}
        </div>
      )}
    </section>
  );
}
