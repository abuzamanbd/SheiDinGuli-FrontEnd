'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { bff } from '@/lib/bff';
import { timeAgoBn, toBn } from '@/lib/bn';
import { isRealId, type CommentItem, type CommentPage } from '@/lib/social';
import { Avatar } from '../cards/Parts';
import { useAuthModal } from '../auth/AuthModal';

const MAX = 2000;
const PAGE = 10;
const REPLY_PAGE = 20;

/**
 * Comments under a post. The page ships only the count; the list is fetched when the reader scrolls near it
 * (10 newest threads, each with its first 3 replies), then "আরও মন্তব্য" / "আরও উত্তর" load the rest on demand.
 */
export function Comments({ postId, enabled = true, initialCount = 0 }: { postId: string; enabled?: boolean; initialCount?: number }) {
  const { user, open } = useAuthModal();
  const real = isRealId(postId);
  const [items, setItems] = useState<CommentItem[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [count, setCount] = useState(initialCount);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const fetchPage = useCallback(async (before: string | null) => {
    const q = `take=${PAGE}${before ? `&before=${encodeURIComponent(before)}` : ''}`;
    const r = await bff<CommentPage>('GET', `public/posts/${postId}/comments?${q}`);
    return r.data ?? { items: [], nextBefore: null };
  }, [postId]);

  const loadFirst = useCallback(async () => {
    const p = await fetchPage(null);
    setItems(p.items); setNext(p.nextBefore);
  }, [fetchPage]);

  // Lazy: nothing is requested until the section is about to scroll into view (or the reader arrives via #c-… / #comments).
  useEffect(() => {
    if (!real || !enabled) { setItems([]); return; }
    const el = anchor.current;
    const go = () => { if (started.current) return; started.current = true; void loadFirst(); };
    if (window.location.hash.startsWith('#c-') || window.location.hash === '#comments' || !el || !('IntersectionObserver' in window)) { go(); return; }
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) { go(); io.disconnect(); } }, { rootMargin: '500px' });
    io.observe(el);
    return () => io.disconnect();
  }, [real, enabled, loadFirst]);

  // Signing in/out changes which "held" comments are yours: refetch if already loaded.
  const firstUser = useRef(true);
  useEffect(() => {
    if (firstUser.current) { firstUser.current = false; return; }
    if (started.current) void loadFirst();
  }, [user?.id, loadFirst]);

  useEffect(() => {
    if (!items || items.length === 0) return;
    const hash = window.location.hash;
    if (hash.startsWith('#c-')) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' });
  }, [items]);

  async function loadMore() {
    if (!next) return;
    setMore(true);
    const p = await fetchPage(next);
    setItems((cur) => [...(cur ?? []), ...p.items.filter((x) => !(cur ?? []).some((y) => y.id === x.id))]);
    setNext(p.nextBefore); setMore(false);
  }

  async function loadReplies(c: CommentItem) {
    const have = c.replies?.length ?? 0;
    const r = await bff<CommentItem[]>('GET', `public/comments/${c.id}/replies?skip=${have}&take=${REPLY_PAGE}`);
    const add = (r.data ?? []).filter((x) => !(c.replies ?? []).some((y) => y.id === x.id));
    setItems((cur) => (cur ?? []).map((t) => (t.id === c.id ? { ...t, replies: [...(t.replies ?? []), ...add] } : t)));
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { open('login'); return; }
    setBusy(true); setError(null); setNotice(null);
    const r = await bff<CommentItem>('POST', `social/posts/${postId}/comments`, { body: text, parentId: replyTo?.id ?? null });
    setBusy(false);
    if (!r.ok || !r.data) { setError(r.message); return; }
    const c = r.data;
    setText(''); setReplyTo(null);
    if (c.status === 'held') setNotice('আপনার মন্তব্যটি পর্যালোচনার জন্য রাখা হয়েছে। অনুমোদন পেলে সবাই দেখতে পাবে।');
    else setCount((n) => n + 1);
    started.current = true;
    // Insert locally instead of refetching: new thread on top, new reply at the end of its thread.
    setItems((cur) => {
      const list = cur ?? [];
      if (!c.parentId) return [{ ...c, replyCount: 0, replies: [] }, ...list];
      return list.map((t) => (t.id === c.parentId ? { ...t, replyCount: (t.replyCount ?? 0) + 1, replies: [...(t.replies ?? []), c] } : t));
    });
  }

  async function remove(c: CommentItem) {
    if (!window.confirm('মন্তব্যটি মুছে ফেলবেন?')) return;
    const r = await bff('DELETE', `social/comments/${c.id}`);
    if (!r.ok) { setError(r.message); return; }
    if (c.status === 'visible') setCount((n) => Math.max(0, n - 1));
    setItems((cur) => (cur ?? []).filter((t) => t.id !== c.id).map((t) => (
      t.replies?.some((x) => x.id === c.id) ? { ...t, replyCount: Math.max(0, (t.replyCount ?? 1) - 1), replies: t.replies.filter((x) => x.id !== c.id) } : t)));
  }

  function renderOne(c: CommentItem, isReply: boolean) {
    const shown = c.replies?.length ?? 0;
    const left = Math.max(0, (c.replyCount ?? 0) - shown);
    return (
      <li key={c.id} id={`c-${c.id}`} className={`c-comment${isReply ? ' is-reply' : ''}${c.status === 'held' ? ' is-held' : ''}`}>
        <Avatar name={c.authorName} />
        <div className="c-comment__main">
          <div className="c-comment__head">
            <Link href={`/author/${c.authorUsername}`}>{c.authorName}</Link>
            <small>{timeAgoBn(c.createdAtUtc)}</small>
            {c.status === 'held' && <em className="c-comment__held">পর্যালোচনায় আছে</em>}
          </div>
          <p className="c-comment__body">{c.body}</p>
          <div className="c-comment__actions">
            {!isReply && c.status === 'visible' && <button type="button" onClick={() => { if (!user) open('login'); else setReplyTo(c); }}>উত্তর দিন</button>}
            {c.isMine && <button type="button" onClick={() => remove(c)}>মুছুন</button>}
          </div>
          {!isReply && shown > 0 && <ul className="c-comment__replies">{c.replies!.map((x) => renderOne(x, true))}</ul>}
          {!isReply && left > 0 && <button type="button" className="c-comment__more" onClick={() => loadReplies(c)}>আরও {toBn(left)}টি উত্তর দেখুন</button>}
        </div>
      </li>
    );
  }

  return (
    <section className="c-comments" id="comments" data-section="post.comments">
      <h2 className="c-comments__title">মন্তব্য {real && enabled ? `(${toBn(count)})` : ''}</h2>

      {!enabled ? <p className="c-comments__off">এই লেখায় মন্তব্য বন্ধ আছে।</p>
        : !real ? <p className="c-comments__off">নমুনা লেখায় মন্তব্য করা যায় না।</p>
        : (
          <form className="c-comments__form" onSubmit={send}>
            {user ? (
              <>
                {replyTo && <div className="c-comments__replying">{replyTo.authorName}-কে উত্তর দিচ্ছেন <button type="button" onClick={() => setReplyTo(null)}>বাতিল</button></div>}
                <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX} rows={3} placeholder="আপনার মতামত লিখুন…" aria-label="মন্তব্য" />
                <div className="c-comments__row">
                  <small>{toBn(text.length)}/{toBn(MAX)}</small>
                  <button type="submit" className="c-btn" disabled={busy || text.trim().length < 2}>{busy ? 'পাঠানো হচ্ছে…' : 'মন্তব্য করুন'}</button>
                </div>
              </>
            ) : (
              <div className="c-comments__login">
                <span>মন্তব্য করতে অ্যাকাউন্টে ঢুকুন। অ্যাকাউন্ট না থাকলে বিনা খরচে খুলে নিন।</span>
                <button type="button" className="c-btn" onClick={() => open('login')}>লগইন / নিবন্ধন</button>
              </div>
            )}
            {error && <p className="c-comments__error" role="alert">{error}</p>}
            {notice && <p className="c-comments__notice" role="status">{notice}</p>}
          </form>
        )}

      <div ref={anchor} />
      {real && enabled && items === null && <p className="c-comments__empty">মন্তব্য লোড হচ্ছে…</p>}
      {items && items.length === 0 && real && enabled && <p className="c-comments__empty">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি আপনিই করুন।</p>}
      <ul className="c-comments__list">{(items ?? []).map((c) => renderOne(c, false))}</ul>
      {next && <button type="button" className="c-btn c-comments__loadmore" onClick={loadMore} disabled={more}>{more ? 'লোড হচ্ছে…' : 'আরও মন্তব্য দেখুন'}</button>}
    </section>
  );
}
