'use client';

import { useCallback, useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { toBn } from '@/lib/bn';
import { uploadImage } from '@/lib/upload';

interface Slot { id: string; key: string; name: string; pageType: number; device: number; sizeHint: string | null; isActive: boolean }
interface Ad { id: string; name: string; kind: number; imageMediaId: string | null; imageUrl: string | null; linkUrl: string | null; altText: string | null; htmlSnippet: string | null;
  startsAtUtc: string | null; endsAtUtc: string | null; weight: number; targetCategoryId: string | null; isActive: boolean; slotIds: string[]; impressions: number; clicks: number }
interface Cat { id: string; name: string; slug: string; parentId: string | null }
interface Draft { id: string | null; name: string; kind: number; imageMediaId: string | null; imageUrl: string | null; linkUrl: string; altText: string; htmlSnippet: string; starts: string; ends: string; weight: number; targetCategoryId: string; slotIds: string[] }

const PAGE = ['যেকোনো পাতা', 'হোম', 'বিভাগ', 'লেখা', 'লেখকের পাতা', 'খোঁজা'];
const DEVICE = ['সব ডিভাইস', 'ডেস্কটপ', 'মোবাইল'];
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
const toIso = (local: string) => (local ? new Date(local).toISOString() : null);
const blank = (): Draft => ({ id: null, name: '', kind: 0, imageMediaId: null, imageUrl: null, linkUrl: 'https://', altText: '', htmlSnippet: '', starts: '', ends: '', weight: 1, targetCategoryId: '', slotIds: [] });

/** Ads: upload a banner (or paste an ad-network snippet), pick the places it appears, set dates and weight, see views and clicks (30 days). */
export function AdsPanel() {
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);

  const load = useCallback(async () => {
    const [a, s, c] = await Promise.all([bff<Ad[]>('GET', 'admin/ads'), bff<Slot[]>('GET', 'admin/ads/slots'), bff<Cat[]>('GET', 'admin/categories')]);
    if (a.ok) setAds(a.data ?? []); else { setAds([]); setMsg({ text: a.message ?? 'ত্রুটি', err: true }); }
    if (s.data) setSlots(s.data);
    if (c.data) setCats(c.data);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const set = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));

  async function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    const r = await uploadImage(file, { maxSide: 1200 });
    if (r.ok && r.data) set({ imageMediaId: r.data.id, imageUrl: r.data.url }); else setMsg({ text: r.message ?? 'ছবি আপলোড হয়নি।', err: true });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true); setMsg(null);
    const body = {
      name: draft.name, kind: draft.kind, imageMediaId: draft.kind === 0 ? draft.imageMediaId : null, linkUrl: draft.kind === 0 ? draft.linkUrl : null, altText: draft.altText || null,
      htmlSnippet: draft.kind === 1 ? draft.htmlSnippet : null, startsAtUtc: toIso(draft.starts), endsAtUtc: toIso(draft.ends), weight: draft.weight,
      targetCategoryId: draft.targetCategoryId || null, slotIds: draft.slotIds
    };
    const r = draft.id ? await bff('PUT', `admin/ads/${draft.id}`, body) : await bff('POST', 'admin/ads', body);
    setBusy(false);
    if (!r.ok) { setMsg({ text: r.message ?? 'সংরক্ষণ হয়নি।', err: true }); return; }
    setDraft(null); setMsg({ text: 'সংরক্ষণ হয়েছে।', err: false }); await load();
  }

  async function toggle(a: Ad) {
    const r = await bff('PUT', `admin/ads/${a.id}/active`, { active: !a.isActive });
    if (r.ok) await load(); else setMsg({ text: r.message ?? 'ত্রুটি', err: true });
  }

  const edit = (a: Ad) => setDraft({ id: a.id, name: a.name, kind: a.kind, imageMediaId: a.imageMediaId, imageUrl: a.imageUrl, linkUrl: a.linkUrl ?? 'https://', altText: a.altText ?? '', htmlSnippet: a.htmlSnippet ?? '',
    starts: toLocal(a.startsAtUtc), ends: toLocal(a.endsAtUtc), weight: a.weight, targetCategoryId: a.targetCategoryId ?? '', slotIds: a.slotIds });

  return (
    <section className="c-catalog" data-section="admin.ads">
      <div className="c-catalog__head"><h2>বিজ্ঞাপন</h2><button type="button" className="c-btn" onClick={() => setDraft(blank())}>+ নতুন বিজ্ঞাপন</button></div>
      {msg && <p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role={msg.err ? 'alert' : 'status'}>{msg.text}</p>}

      {draft && (
        <form className="c-catalog__form" onSubmit={save}>
          <strong>{draft.id ? 'বিজ্ঞাপন সম্পাদনা' : 'নতুন বিজ্ঞাপন'}</strong>
          <div className="c-catalog__cols">
            <label>নাম (শুধু আপনার জন্য)<input value={draft.name} onChange={(e) => set({ name: e.target.value })} required maxLength={150} /></label>
            <label>ধরন<select value={draft.kind} onChange={(e) => set({ kind: Number(e.target.value) })}><option value={0}>ছবি + লিংক</option><option value={1}>বিজ্ঞাপন নেটওয়ার্কের কোড (HTML)</option></select></label>
            <label>ওজন (বেশি = বেশিবার)<input type="number" min={1} max={100} value={draft.weight} onChange={(e) => set({ weight: Math.max(1, Number(e.target.value) || 1) })} /></label>
          </div>
          {draft.kind === 0 ? (
            <>
              <label>ছবি<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pickImage} /></label>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {draft.imageUrl && <img src={draft.imageUrl} alt="" style={{ maxWidth: 320, borderRadius: 10 }} />}
              <div className="c-catalog__cols">
                <label>ক্লিকে যাবে (https://…)<input value={draft.linkUrl} onChange={(e) => set({ linkUrl: e.target.value })} maxLength={1000} /></label>
                <label>ছবির বিবরণ (alt)<input value={draft.altText} onChange={(e) => set({ altText: e.target.value })} maxLength={300} /></label>
              </div>
            </>
          ) : (
            <label>কোড (একটি সুরক্ষিত ফ্রেমের ভেতরে চলবে)<textarea rows={5} value={draft.htmlSnippet} onChange={(e) => set({ htmlSnippet: e.target.value })} maxLength={20000} /></label>
          )}
          <div className="c-catalog__cols">
            <label>শুরু (ঐচ্ছিক)<input type="datetime-local" value={draft.starts} onChange={(e) => set({ starts: e.target.value })} /></label>
            <label>শেষ (ঐচ্ছিক)<input type="datetime-local" value={draft.ends} onChange={(e) => set({ ends: e.target.value })} /></label>
            <label>শুধু এই বিভাগের পাতায়<select value={draft.targetCategoryId} onChange={(e) => set({ targetCategoryId: e.target.value })}><option value="">সব জায়গায়</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? '— ' : ''}{c.name}</option>)}</select></label>
          </div>
          <fieldset className="c-ads__slots"><legend>কোথায় দেখাবে</legend>
            {slots.map((s) => (
              <label key={s.id} className="c-ads__slot"><input type="checkbox" checked={draft.slotIds.includes(s.id)} onChange={(e) => set({ slotIds: e.target.checked ? [...draft.slotIds, s.id] : draft.slotIds.filter((x) => x !== s.id) })} />
                {s.name} <small>{PAGE[s.pageType]} · {DEVICE[s.device]}{s.sizeHint ? ` · ${s.sizeHint}` : ''}</small></label>
            ))}
          </fieldset>
          <div className="c-catalog__btns"><button type="submit" className="c-btn" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ'}</button><button type="button" className="c-btn c-btn--ghost" onClick={() => setDraft(null)}>বাতিল</button></div>
        </form>
      )}

      {ads === null && <p>লোড হচ্ছে…</p>}
      {ads?.length === 0 && <p className="c-comments__empty">এখনো কোনো বিজ্ঞাপন নেই।</p>}
      <ul className="c-catalog__list">
        {ads?.map((a) => (
          <li key={a.id} className={`c-catalog__row${a.isActive ? '' : ' is-off'}`}>
            <div className="c-catalog__name"><b>{a.name}</b><small>{a.kind === 0 ? 'ছবি' : 'কোড'} · {toBn(a.slotIds.length)}টি জায়গা · ৩০ দিনে {toBn(a.impressions)} বার দেখা, {toBn(a.clicks)} ক্লিক{a.isActive ? '' : ' · বন্ধ'}</small></div>
            <div className="c-catalog__btns"><button type="button" className="c-btn c-btn--ghost" onClick={() => edit(a)}>সম্পাদনা</button><button type="button" className="c-btn c-btn--ghost" onClick={() => toggle(a)}>{a.isActive ? 'বন্ধ করুন' : 'চালু করুন'}</button></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
