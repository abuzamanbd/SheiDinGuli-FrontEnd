'use client';

import { useCallback, useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { RichEditor } from '../editor/RichEditor';
import type { BodyFontId } from '@/lib/taxonomy';

interface Item { id: string; slug: string; title: string; isActive: boolean }
interface Full { id: string; slug: string; title: string; bodyHtml: string; isActive: boolean }
interface Draft { id: string | null; slug: string; title: string; bodyHtml: string }

/** About / terms / privacy... pages shown at /page/<slug>. Link them from the menu editor ("পেজ"). */
export function PagesPanel() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [font, setFont] = useState<BodyFontId>('tiro');
  const [size, setSize] = useState(18);

  const load = useCallback(async () => {
    const r = await bff<Item[]>('GET', 'admin/pages');
    if (r.ok) setItems(r.data ?? []); else { setItems([]); setMsg({ text: r.message ?? 'ত্রুটি', err: true }); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function edit(id: string) {
    const r = await bff<Full>('GET', `admin/pages/${id}`);
    if (r.ok && r.data) setDraft({ id: r.data.id, slug: r.data.slug, title: r.data.title, bodyHtml: r.data.bodyHtml });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true); setMsg(null);
    const body = { slug: draft.slug, title: draft.title, bodyHtml: draft.bodyHtml };
    const r = draft.id ? await bff('PUT', `admin/pages/${draft.id}`, body) : await bff('POST', 'admin/pages', body);
    setBusy(false);
    if (!r.ok) { setMsg({ text: r.message ?? 'সংরক্ষণ হয়নি।', err: true }); return; }
    setDraft(null); setMsg({ text: 'সংরক্ষণ হয়েছে।', err: false }); await load();
  }

  async function toggle(p: Item) {
    const r = await bff('PUT', `admin/pages/${p.id}/active`, { active: !p.isActive });
    if (r.ok) await load(); else setMsg({ text: r.message ?? 'ত্রুটি', err: true });
  }

  return (
    <section className="c-catalog" data-section="admin.pages">
      <div className="c-catalog__head"><h2>স্থির পাতা</h2><button type="button" className="c-btn" onClick={() => setDraft({ id: null, slug: '', title: '', bodyHtml: '' })}>+ নতুন পাতা</button></div>
      {msg && <p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role={msg.err ? 'alert' : 'status'}>{msg.text}</p>}

      {draft && (
        <form className="c-catalog__form" onSubmit={save} key={draft.id ?? 'new'}>
          <div className="c-catalog__cols">
            <label>শিরোনাম<input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required maxLength={200} /></label>
            <label>স্লাগ (/page/…)<input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} required maxLength={80} /></label>
          </div>
          <RichEditor initialHtml={draft.bodyHtml} onChange={(html) => setDraft((d) => (d ? { ...d, bodyHtml: html } : d))} font={font} size={size} poemMode={false} onFont={setFont} onSize={setSize} onPoem={() => {}} />
          <div className="c-catalog__btns"><button type="submit" className="c-btn" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ'}</button><button type="button" className="c-btn c-btn--ghost" onClick={() => setDraft(null)}>বাতিল</button></div>
        </form>
      )}

      {items === null && <p>লোড হচ্ছে…</p>}
      <ul className="c-catalog__list">
        {items?.map((p) => (
          <li key={p.id} className={`c-catalog__row${p.isActive ? '' : ' is-off'}`}>
            <div className="c-catalog__name"><b>{p.title}</b><small>/page/{p.slug}{p.isActive ? '' : ' · লুকানো'}</small></div>
            <div className="c-catalog__btns">
              <button type="button" className="c-btn c-btn--ghost" onClick={() => edit(p.id)}>সম্পাদনা</button>
              <button type="button" className="c-btn c-btn--ghost" onClick={() => toggle(p)}>{p.isActive ? 'লুকান' : 'দেখান'}</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
