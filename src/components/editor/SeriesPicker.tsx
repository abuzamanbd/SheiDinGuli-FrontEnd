'use client';

import { useEffect, useState } from 'react';
import { bff } from '@/lib/bff';

interface Item { id: string; slug: string; title: string; postCount: number }

/** Put this post in one of the author's series (or start a new one). Saved straight away; needs a saved draft. */
export function SeriesPicker({ postId, disabled }: { postId: string; disabled?: boolean }) {
  const [list, setList] = useState<Item[]>([]);
  const [value, setValue] = useState('');
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const [l, c] = await Promise.all([bff<Item[]>('GET', 'users/me/series'), bff<{ seriesId: string | null }>('GET', `posts/${postId}/series`)]);
      if (!live) return;
      setList(l.data ?? []); setValue(c.data?.seriesId ?? '');
    })();
    return () => { live = false; };
  }, [postId]);

  async function assign(seriesId: string) {
    const r = await bff('PUT', `posts/${postId}/series`, { seriesId: seriesId || null });
    if (r.ok) { setValue(seriesId); setMsg('সংরক্ষিত হয়েছে।'); } else setMsg(r.message ?? 'সংরক্ষণ করা যায়নি।');
  }

  async function create() {
    const t = name.trim();
    if (t.length < 2) return;
    const r = await bff<Item>('POST', 'users/me/series', { title: t });
    if (!r.ok || !r.data) { setMsg(r.message ?? 'ধারাবাহিক খোলা যায়নি।'); return; }
    setList((x) => [r.data!, ...x]); setName(''); setAdding(false);
    await assign(r.data.id);
  }

  return (
    <div className="p-write__series">
      <label htmlFor="ed-series">ধারাবাহিক (ঐচ্ছিক)</label>
      <div className="p-write__series-row">
        <select id="ed-series" className="c-select" disabled={disabled} value={value} onChange={(e) => void assign(e.target.value)}>
          <option value="">কোনো ধারাবাহিকে নয়</option>
          {list.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        {!disabled && <button type="button" className="c-btn c-btn--ghost" onClick={() => setAdding(!adding)}>+ নতুন ধারাবাহিক</button>}
      </div>
      {adding && (
        <div className="p-write__series-row">
          <input className="c-input" maxLength={200} value={name} placeholder="ধারাবাহিকের নাম" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void create(); } }} />
          <button type="button" className="c-btn" onClick={create} disabled={name.trim().length < 2}>খুলুন</button>
        </div>
      )}
      {msg && <small className="c-field__hint" role="status">{msg}</small>}
    </div>
  );
}
