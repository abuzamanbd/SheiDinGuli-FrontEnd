'use client';

import { useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { DEFAULT_HOME } from '@/lib/home-default';
import type { HomeConfig, SectionConfig, SectionSource } from '@/lib/types';

interface Cat { id: string; name: string; slug: string; parentId: string | null }

/** What each block of the home page can be set up with. */
const INFO: Record<string, { label: string; source?: boolean; count?: boolean; text?: boolean; link?: boolean; body?: boolean; button?: boolean }> = {
  'home.ad.top': { label: 'ওপরের বিজ্ঞাপন' },
  'home.hero.latest': { label: 'সর্বশেষ লেখার তালিকা', source: true, count: true, text: true },
  'home.hero.slider': { label: 'বড় স্লাইডার', source: true, count: true, text: true },
  'home.hero.top': { label: 'শীর্ষ লেখা (দিন/সপ্তাহ/মাস)', source: true, count: true, text: true, link: true },
  'home.categories': { label: 'বিভাগের টাইল', text: true },
  'home.stories': { label: 'গল্পের ব্লক', source: true, count: true, text: true, link: true },
  'home.poems': { label: 'কবিতার ব্লক', source: true, count: true, text: true, link: true },
  'home.memories': { label: 'স্মৃতিকথার ব্লক', source: true, count: true, text: true, link: true },
  'home.sidebar.cta': { label: 'পাশের "লেখা শুরু করুন" কার্ড', text: true, body: true, button: true },
  'home.sidebar.topics': { label: 'পাশের বিষয়সমূহ', text: true },
  'home.sidebar.ad': { label: 'পাশের বিজ্ঞাপন' },
  'home.authors': { label: 'লেখকদের তালিকা', count: true, text: true, link: true },
  'home.newsletter': { label: 'নিউজলেটার ব্লক', text: true, body: true }
};
const MODES: [SectionSource['mode'], string][] = [['latest', 'সর্বশেষ'], ['top', 'জনপ্রিয় (শীর্ষ)'], ['category', 'একটি বিভাগ থেকে'], ['postType', 'একটি ধরন থেকে']];
const TYPES: [string, string][] = [['story', 'গল্প'], ['poem', 'কবিতা'], ['memory', 'স্মৃতিকথা']];
const PERIODS: [string, string][] = [['day', 'আজ'], ['week', 'সপ্তাহ'], ['month', 'মাস'], ['all', 'সব সময়']];

/** Home page: choose the layout, switch blocks on/off, and set what each block shows. Saved for everyone with "সংরক্ষণ". */
export function HomeEditor() {
  const [cfg, setCfg] = useState<HomeConfig | null>(null);
  const [cats, setCats] = useState<Cat[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);

  useEffect(() => {
    void Promise.all([bff<HomeConfig | null>('GET', 'admin/settings/home'), bff<Cat[]>('GET', 'admin/categories')]).then(([h, c]) => {
      if (c.data) setCats(c.data);
      const saved = h.data;
      if (saved && Array.isArray(saved.sections)) {
        const known = new Set(saved.sections.map((s) => s.key));
        setCfg({ layout: saved.layout === 'classic' ? 'classic' : 'magazine', sections: [...saved.sections, ...DEFAULT_HOME.sections.filter((s) => !known.has(s.key))] });
      } else setCfg(DEFAULT_HOME);
      if (!h.ok) setMsg({ text: h.message ?? 'লোড করা যায়নি।', err: true });
    });
  }, []);

  const patch = (key: string, p: Partial<SectionConfig>) => setCfg((c) => (c ? { ...c, sections: c.sections.map((s) => (s.key === key ? { ...s, ...p } : s)) } : c));

  function setMode(key: string, mode: SectionSource['mode']) {
    const src: SectionSource = mode === 'latest' ? { mode } : mode === 'top' ? { mode, metric: 'views', period: 'week' } : mode === 'category' ? { mode, categorySlug: cats.find((c) => !c.parentId)?.slug ?? '' } : { mode: 'postType', typeKey: 'story' };
    patch(key, { source: src });
  }

  async function save() {
    if (!cfg) return;
    setBusy(true); setMsg(null);
    const body = {
      layout: cfg.layout,
      sections: cfg.sections.map((s) => ({ ...s, source: s.source ? { mode: s.source.mode, metric: s.source.mode === 'top' ? s.source.metric : undefined, period: s.source.mode === 'top' ? s.source.period : undefined, categorySlug: s.source.mode === 'category' ? s.source.categorySlug : undefined, typeKey: s.source.mode === 'postType' ? s.source.typeKey : undefined, postIds: s.source.mode === 'manual' ? s.source.postIds : undefined } : undefined }))
    };
    const r = await bff('PUT', 'admin/settings/home', body);
    setBusy(false);
    setMsg(r.ok ? { text: 'সংরক্ষণ হয়েছে। হোমপেজে এখনই দেখা যাবে।', err: false } : { text: r.message ?? 'সংরক্ষণ হয়নি।', err: true });
  }

  if (!cfg) return <p>লোড হচ্ছে…</p>;
  return (
    <section className="c-catalog" data-section="admin.home">
      <div className="c-catalog__head"><h2>হোমপেজ সাজানো</h2><button type="button" className="c-btn" disabled={busy} onClick={save}>{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ'}</button></div>
      {msg && <p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role={msg.err ? 'alert' : 'status'}>{msg.text}</p>}

      <div className="c-catalog__form">
        <strong>লেআউট</strong>
        <div className="c-catalog__btns">
          {(['magazine', 'classic'] as const).map((l) => <button key={l} type="button" className={`c-chip${cfg.layout === l ? ' is-on' : ''}`} onClick={() => setCfg({ ...cfg, layout: l })}>{l === 'magazine' ? 'ম্যাগাজিন' : 'ক্লাসিক'}</button>)}
        </div>
        <small>লেআউট বদলালে ব্লকগুলোর সাজানোর ধরন বদলায়। ব্লকের ক্রম লেআউটই ঠিক করে।</small>
      </div>

      <ul className="c-catalog__list">
        {cfg.sections.filter((s) => INFO[s.key]).map((s) => {
          const info = INFO[s.key];
          return (
            <li key={s.key} className={`c-homeed__item${s.enabled ? '' : ' is-off'}`}>
              <label className="c-homeed__head"><input type="checkbox" checked={s.enabled} onChange={(e) => patch(s.key, { enabled: e.target.checked })} /> <b>{info.label}</b> <small>{s.key}</small></label>
              {s.enabled && (info.text || info.source || info.count || info.link || info.body) && (
                <div className="c-catalog__form">
                  <div className="c-catalog__cols">
                    {info.text && <label>শিরোনাম<input value={s.title ?? ''} maxLength={120} onChange={(e) => patch(s.key, { title: e.target.value })} /></label>}
                    {info.text && s.subtitle !== undefined && <label>ছোট শিরোনাম<input value={s.subtitle ?? ''} maxLength={120} onChange={(e) => patch(s.key, { subtitle: e.target.value })} /></label>}
                    {info.count && <label>কয়টি দেখাবে<input type="number" min={1} max={20} value={s.count ?? 4} onChange={(e) => patch(s.key, { count: Math.min(20, Math.max(1, Number(e.target.value) || 1)) })} /></label>}
                  </div>
                  {info.source && (
                    <div className="c-catalog__cols">
                      <label>কোন লেখা<select value={s.source?.mode ?? 'latest'} onChange={(e) => setMode(s.key, e.target.value as SectionSource['mode'])}>
                        {s.source?.mode === 'manual' && <option value="manual">সম্পাদকের বাছাই (বর্তমান)</option>}
                        {MODES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                      </select></label>
                      {s.source?.mode === 'top' && <>
                        <label>যা দিয়ে মাপা হবে<select value={s.source.metric} onChange={(e) => patch(s.key, { source: { ...(s.source as Extract<SectionSource, { mode: 'top' }>), metric: e.target.value as 'views' | 'likes' } })}><option value="views">পাঠ সংখ্যা</option><option value="likes">পছন্দ</option></select></label>
                        <label>শুরুর সময়কাল<select value={s.source.period} onChange={(e) => patch(s.key, { source: { ...(s.source as Extract<SectionSource, { mode: 'top' }>), period: e.target.value as 'day' | 'week' | 'month' | 'all' } })}>{PERIODS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
                      </>}
                      {s.source?.mode === 'category' && <label>বিভাগ<select value={s.source.categorySlug} onChange={(e) => patch(s.key, { source: { mode: 'category', categorySlug: e.target.value } })}>{cats.map((c) => <option key={c.id} value={c.slug}>{c.parentId ? '— ' : ''}{c.name}</option>)}</select></label>}
                      {s.source?.mode === 'postType' && <label>ধরন<select value={s.source.typeKey} onChange={(e) => patch(s.key, { source: { mode: 'postType', typeKey: e.target.value as 'story' | 'poem' | 'memory' } })}>{TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>}
                    </div>
                  )}
                  {info.link && <div className="c-catalog__cols"><label>লিংকের লেখা<input value={s.linkLabel ?? ''} maxLength={60} onChange={(e) => patch(s.key, { linkLabel: e.target.value })} /></label><label>লিংকের ঠিকানা<input value={s.linkHref ?? ''} maxLength={200} placeholder="/category/..." onChange={(e) => patch(s.key, { linkHref: e.target.value })} /></label></div>}
                  {info.body && <label>বর্ণনা<textarea rows={2} maxLength={500} value={s.body ?? ''} onChange={(e) => patch(s.key, { body: e.target.value })} /></label>}
                  {info.button && <label>বোতামের লেখা<input value={s.buttonLabel ?? ''} maxLength={60} onChange={(e) => patch(s.key, { buttonLabel: e.target.value })} /></label>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
