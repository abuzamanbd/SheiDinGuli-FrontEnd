'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { bff } from '@/lib/bff';
import { toBn } from '@/lib/bn';

interface Cat { id: string; parentId: string | null; slug: string; nameBn: string; description: string | null; sortOrder: number; isActive: boolean; postCount: number }
interface Draft { id: string | null; parentId: string | null; slug: string; nameBn: string; description: string; sortOrder: number }
const empty = (parentId: string | null = null): Draft => ({ id: null, parentId, slug: '', nameBn: '', description: '', sortOrder: 0 });

/** Categories and subcategories (two levels). Hiding a category takes it and its posts off the public site. */
export function CategoriesPanel() {
  const [items, setItems] = useState<Cat[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await bff<Cat[]>('GET', 'admin/catalog/categories');
    if (r.ok) setItems(r.data ?? []); else { setItems([]); setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true }); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const tree = useMemo(() => {
    const roots = (items ?? []).filter((c) => !c.parentId);
    return roots.flatMap((r) => [r, ...(items ?? []).filter((c) => c.parentId === r.id)]);
  }, [items]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true); setMsg(null);
    const body = { parentId: draft.parentId, slug: draft.slug, nameBn: draft.nameBn, description: draft.description || null, sortOrder: draft.sortOrder };
    const r = draft.id ? await bff('PUT', `admin/catalog/categories/${draft.id}`, body) : await bff('POST', 'admin/catalog/categories', body);
    setBusy(false);
    if (!r.ok) { setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true }); return; }
    setDraft(null); setMsg({ text: 'সংরক্ষণ হয়েছে।', err: false }); await load();
  }

  async function toggle(c: Cat) {
    if (c.isActive && !window.confirm(`“${c.nameBn}” লুকালে এর লেখাগুলোও সাইটে দেখা যাবে না। এগোবেন?`)) return;
    const r = await bff('PUT', `admin/catalog/categories/${c.id}/active`, { active: !c.isActive });
    if (r.ok) await load(); else setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true });
  }

  const set = (k: keyof Draft, v: string | number) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <section className="c-catalog" data-section="admin.categories">
      <div className="c-catalog__head"><h2>ধরন ও উপধরন (বিভাগ)</h2><button type="button" className="c-btn" onClick={() => setDraft(empty())}>+ নতুন বিভাগ</button></div>
      {msg && <p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role={msg.err ? 'alert' : 'status'}>{msg.text}</p>}

      {draft && (
        <form className="c-catalog__form" onSubmit={save}>
          <strong>{draft.id ? 'বিভাগ সম্পাদনা' : draft.parentId ? 'নতুন উপবিভাগ' : 'নতুন বিভাগ'}</strong>
          <div className="c-catalog__cols">
            <label>নাম<input value={draft.nameBn} onChange={(e) => set('nameBn', e.target.value)} required maxLength={80} /></label>
            <label>স্লাগ (লিংকে যা দেখাবে)<input value={draft.slug} onChange={(e) => set('slug', e.target.value)} required maxLength={60} /></label>
            <label>ক্রম<input type="number" value={draft.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value))} /></label>
          </div>
          <label>বর্ণনা (ঐচ্ছিক)<textarea rows={2} value={draft.description} onChange={(e) => set('description', e.target.value)} maxLength={300} /></label>
          <div className="c-catalog__btns"><button type="submit" className="c-btn" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ'}</button><button type="button" className="c-btn c-btn--ghost" onClick={() => setDraft(null)}>বাতিল</button></div>
        </form>
      )}

      {items === null && <p>লোড হচ্ছে…</p>}
      <ul className="c-catalog__list">
        {tree.map((c) => (
          <li key={c.id} className={`c-catalog__row${c.parentId ? ' is-child' : ''}${c.isActive ? '' : ' is-off'}`}>
            <div className="c-catalog__name"><b>{c.nameBn}</b><small>/{c.slug} · {toBn(c.postCount)}টি লেখা{c.isActive ? '' : ' · লুকানো'}</small></div>
            <div className="c-catalog__btns">
              {!c.parentId && <button type="button" className="c-btn c-btn--ghost" onClick={() => setDraft(empty(c.id))}>+ উপবিভাগ</button>}
              <button type="button" className="c-btn c-btn--ghost" onClick={() => setDraft({ id: c.id, parentId: c.parentId, slug: c.slug, nameBn: c.nameBn, description: c.description ?? '', sortOrder: c.sortOrder })}>সম্পাদনা</button>
              <button type="button" className="c-btn c-btn--ghost" onClick={() => toggle(c)}>{c.isActive ? 'লুকান' : 'দেখান'}</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
