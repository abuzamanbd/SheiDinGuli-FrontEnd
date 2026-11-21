'use client';

import { useCallback, useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { toBn } from '@/lib/bn';

interface District { id: string; name: string; isActive: boolean; thanaCount: number }
interface Division { id: string; name: string; isActive: boolean; districts: District[] }
interface Country { id: string; iso2: string; name: string; isActive: boolean; divisionLabel: string; districtLabel: string; thanaLabel: string; divisions: Division[] }
interface Item { id: string; name: string; isActive: boolean }

type Level = 'country' | 'division' | 'district' | 'thana' | 'village';

/** Country > division/state > district > thana > village. Add names, switch any of them off. */
export function GeoPanel() {
  const [countries, setCountries] = useState<Country[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [dist, setDist] = useState<{ d: District; label: string; thanaLabel: string } | null>(null);
  const [thanas, setThanas] = useState<Item[] | null>(null);
  const [thana, setThana] = useState<Item | null>(null);
  const [villages, setVillages] = useState<Item[] | null>(null);
  const [text, setText] = useState('');
  const [vText, setVText] = useState('');
  const [adding, setAdding] = useState<Record<string, string>>({});

  const fail = (m?: string | null) => setMsg({ ok: false, t: m ?? 'কাজটি করা যায়নি।' });
  const load = useCallback(async () => {
    const r = await bff<Country[]>('GET', 'admin/geo');
    if (r.ok && r.data) setCountries(r.data); else { setCountries([]); fail(r.message); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function openDistrict(d: District, label: string, thanaLabel: string) {
    setDist({ d, label, thanaLabel }); setThanas(null); setThana(null); setVillages(null); setText('');
    const r = await bff<Item[]>('GET', `admin/geo/districts/${d.id}/thanas`);
    setThanas(r.data ?? []);
  }
  async function openThana(t: Item) {
    setThana(t); setVillages(null); setVText('');
    const r = await bff<Item[]>('GET', `admin/geo/thanas/${t.id}/villages`);
    setVillages(r.data ?? []);
  }
  const names = (s: string) => s.split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean);

  async function addThanas() {
    if (!dist) return;
    const n = names(text); if (!n.length) return;
    const r = await bff<{ added: number }>('POST', `admin/geo/districts/${dist.d.id}/thanas`, { names: n });
    if (r.ok) { setMsg({ ok: true, t: `${toBn(r.data?.added ?? 0)}টি যোগ হয়েছে।` }); setText(''); await openDistrict(dist.d, dist.label, dist.thanaLabel); await load(); } else fail(r.message);
  }
  async function addVillages() {
    if (!thana) return;
    const n = names(vText); if (!n.length) return;
    const r = await bff<{ added: number }>('POST', `admin/geo/thanas/${thana.id}/villages`, { names: n });
    if (r.ok) { setMsg({ ok: true, t: `${toBn(r.data?.added ?? 0)}টি গ্রাম যোগ হয়েছে।` }); setVText(''); await openThana(thana); } else fail(r.message);
  }
  async function addName(kind: 'divisions' | 'districts', parentId: string) {
    const key = kind + parentId; const name = (adding[key] ?? '').trim(); if (!name) return;
    const r = await bff('POST', `admin/geo/${kind === 'divisions' ? 'countries' : 'divisions'}/${parentId}/${kind}`, { name });
    if (r.ok) { setAdding((a) => ({ ...a, [key]: '' })); setMsg({ ok: true, t: 'যোগ হয়েছে।' }); await load(); } else fail(r.message);
  }
  async function toggle(level: Level, id: string, active: boolean, after: () => Promise<void>) {
    const r = await bff('PUT', `admin/geo/${level}/${id}/active`, { active: !active });
    if (r.ok) await after(); else fail(r.message);
  }

  const toggleBtn = (level: Level, x: { id: string; isActive: boolean }, after: () => Promise<void>) => (
    <button type="button" className="c-btn c-btn--ghost" onClick={() => toggle(level, x.id, x.isActive, after)}>{x.isActive ? 'বন্ধ করুন' : 'চালু করুন'}</button>
  );
  const addBox = (key: string, ph: string, onAdd: () => void) => (
    <div className="p-write__series-row">
      <input className="c-input" placeholder={ph} maxLength={100} value={adding[key] ?? ''} onChange={(e) => setAdding((a) => ({ ...a, [key]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onAdd(); } }} />
      <button type="button" className="c-btn" disabled={!(adding[key] ?? '').trim()} onClick={onAdd}>যোগ করুন</button>
    </div>
  );

  return (
    <section className="c-catalog" data-section="admin.geo">
      <div className="c-catalog__head"><h2>দেশ, বিভাগ, জেলা ও থানা</h2></div>
      {msg && <p className={`c-catalog__msg${msg.ok ? '' : ' is-err'}`} role="status">{msg.t}</p>}
      {countries === null && <p>লোড হচ্ছে…</p>}
      {countries?.map((c) => (
        <div key={c.id} data-country={c.iso2}>
          <h3 className="c-catalog__sub">{c.name} <small>({c.divisionLabel} › {c.districtLabel} › {c.thanaLabel} › গ্রাম)</small>{!c.isActive && ' · বন্ধ'}</h3>
          {c.divisions.map((v) => (
            <div key={v.id}>
              <h4 className="c-catalog__sub">{v.name} {c.divisionLabel}{!v.isActive && ' · বন্ধ'}</h4>
              <ul className="c-catalog__list">
                {v.districts.map((d) => (
                  <li key={d.id} className={`c-catalog__row${dist?.d.id === d.id ? ' is-sel' : ''}${d.isActive ? '' : ' is-off'}`}>
                    <div className="c-catalog__name"><b>{d.name}</b><small>{toBn(d.thanaCount)}টি {c.thanaLabel}{d.isActive ? '' : ' · বন্ধ'}</small></div>
                    <div className="c-catalog__btns">
                      <button type="button" className="c-btn c-btn--ghost" onClick={() => openDistrict(d, c.districtLabel, c.thanaLabel)}>{c.thanaLabel}</button>
                      {toggleBtn('district', d, load)}
                    </div>
                  </li>
                ))}
              </ul>
              {addBox('districts' + v.id, `নতুন ${c.districtLabel}-এর নাম`, () => addName('districts', v.id))}
              <div className="c-catalog__btns">{toggleBtn('division', v, load)}</div>
            </div>
          ))}
          {addBox('divisions' + c.id, `নতুন ${c.divisionLabel}-এর নাম`, () => addName('divisions', c.id))}
        </div>
      ))}

      {dist && (
        <div className="c-catalog__form" style={{ marginTop: 16 }}>
          <strong>{dist.d.name}-এর {dist.thanaLabel}</strong>
          {thanas === null ? <small>লোড হচ্ছে…</small> : thanas.length === 0 ? <small>এখনো কিছু নেই।</small> : (
            <ul className="c-catalog__list">{thanas.map((t) => (
              <li key={t.id} className={`c-catalog__row${t.isActive ? '' : ' is-off'}${thana?.id === t.id ? ' is-sel' : ''}`}>
                <div className="c-catalog__name"><b>{t.name}</b></div>
                <div className="c-catalog__btns">
                  <button type="button" className="c-btn c-btn--ghost" onClick={() => openThana(t)}>গ্রাম</button>
                  {toggleBtn('thana', t, () => openDistrict(dist.d, dist.label, dist.thanaLabel))}
                </div>
              </li>
            ))}</ul>
          )}
          <label className="c-field__label" htmlFor="geo-add">নতুন {dist.thanaLabel} (প্রতি লাইনে একটি)</label>
          <textarea id="geo-add" className="c-input" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" className="c-btn" onClick={addThanas} disabled={!text.trim()}>যোগ করুন</button>
        </div>
      )}

      {thana && (
        <div className="c-catalog__form" style={{ marginTop: 16 }}>
          <strong>{thana.name}-এর গ্রাম</strong>
          {villages === null ? <small>লোড হচ্ছে…</small> : villages.length === 0 ? <small>এখনো কোনো গ্রাম নেই।</small> : (
            <ul className="c-catalog__list">{villages.map((x) => (
              <li key={x.id} className={`c-catalog__row${x.isActive ? '' : ' is-off'}`}>
                <div className="c-catalog__name"><b>{x.name}</b></div>
                <div className="c-catalog__btns">{toggleBtn('village', x, () => openThana(thana))}</div>
              </li>
            ))}</ul>
          )}
          <label className="c-field__label" htmlFor="geo-vadd">নতুন গ্রাম (প্রতি লাইনে একটি)</label>
          <textarea id="geo-vadd" className="c-input" rows={4} value={vText} onChange={(e) => setVText(e.target.value)} />
          <button type="button" className="c-btn" onClick={addVillages} disabled={!vText.trim()}>যোগ করুন</button>
        </div>
      )}
    </section>
  );
}
