'use client';

import { useMemo, useState } from 'react';
import { bff } from '@/lib/bff';
import { toBn } from '@/lib/bn';
import { uploadImage } from '@/lib/upload';
import {
  BUDGETS, DURATIONS, TARGETS, TARGET_SHORT, addDays, basketTotals, dayLabel, discountPercent, money, todayDhaka, unitText,
  type Account, type AdReq, type BasketItem, type Group, type RateCard
} from '@/lib/advertiser';
import { AdSlotMap } from './AdSlotMap';

interface Img { id: string; url: string }
const PAGES: [Group, string][] = [['home', 'হোমপেজ'], ['article', 'লেখার পাতা'], ['other', 'অন্যান্য']];
const FIRST: Record<Group, string> = { home: 'H2', article: 'A1', other: 'C1' };
const STEPS = ['জায়গা বাছাই', 'বিস্তারিত ও ছবি', 'যাচাই ও জমা'];

/** Three steps: pick places on the site map, fill in the details and pictures, check and send. Also edits a draft / a request staff sent back. */
export function NewAdWizard({ account, card, initial, onDone, onCancel }: { account: Account; card: RateCard | null; initial: AdReq | null; onDone: (r: AdReq) => void; onCancel: () => void }) {
  const today = todayDhaka();
  const products = card?.products ?? [];
  const currency = card?.currency ?? 'BDT';

  const [step, setStep] = useState(1);
  const [page, setPage] = useState<Group>('home');
  const [focus, setFocus] = useState('H2');
  const [items, setItems] = useState<BasketItem[]>(() => initial?.lines.map((l) => ({ code: l.productCode, units: l.units })) ?? []);
  const [pending, setPending] = useState<Record<string, number>>({});
  const [images, setImages] = useState<Record<string, Img>>(() => Object.fromEntries((initial?.lines ?? []).filter((l) => l.imageMediaId && l.imageUrl).map((l) => [l.productCode, { id: l.imageMediaId!, url: l.imageUrl! }])));
  const [f, setF] = useState({
    title: initial?.title ?? '', phone: initial?.phone ?? account.phone, start: initial?.startDate ?? addDays(today, 3), link: initial?.targetUrl ?? 'https://',
    targets: initial?.targets ?? ['all'], note: initial?.note ?? '', budget: initial?.budget ?? BUDGETS[0], months: initial?.quoteMonths ?? 1, policy: initial?.policyAccepted ?? false
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState<AdReq | null>(null);

  const totals = useMemo(() => basketTotals(card, items), [card, items]);
  const prod = (code: string) => products.find((p) => p.code === code);
  const foc = prod(focus);
  const inBasket = items.find((i) => i.code === focus);
  const fixed = !!foc && foc.mode === 'fixed' && !!foc.price;
  const durations = foc?.unit === 'month' ? [1, 3, 6] : DURATIONS;
  const fw = pending[focus] ?? inBasket?.units ?? (foc?.unit === 'issue' ? 1 : 2);
  const gross = fixed && foc ? foc.price! * fw : 0;
  const lineTotal = gross - Math.round((gross * discountPercent(card, fw)) / 100);
  const off = !foc || foc.soon || !foc.active;
  const needsQuote = totals.quotes > 0;
  const fixedItems = items.filter((i) => prod(i.code)?.mode === 'fixed');

  function add() {
    if (!foc || off) return;
    const units = fixed ? fw : f.months;
    setItems((l) => l.filter((i) => i.code !== foc.code).concat({ code: foc.code, units }));
  }

  async function pick(code: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setErr(null);
    const r = await uploadImage(file, { maxSide: 1400 });
    if (r.ok && r.data) setImages((m) => ({ ...m, [code]: { id: r.data!.id, url: r.data!.url } })); else setErr(r.message ?? 'ছবি আপলোড হয়নি।');
  }

  function next() {
    setErr(null);
    if (step === 1) { if (items.length === 0) return setErr('ম্যাপ থেকে অন্তত একটি জায়গা বেছে নিন।'); return setStep(2); }
    if (step === 2) {
      if (f.title.trim().length < 2) return setErr('ক্যাম্পেইনের নাম দিন।');
      if (f.phone.trim().length < 6) return setErr('মোবাইল নম্বর দিন।');
      if (!/^https?:\/\/\S+\.\S+/.test(f.link.trim())) return setErr('ক্লিক করলে কোথায় যাবে, সেই লিংক দিন (https://…)।');
      const miss = fixedItems.filter((i) => !images[i.code]).map((i) => i.code);
      if (miss.length) return setErr(`${miss.join(', ')}-এর ছবি দিন।`);
      if (!f.policy) return setErr('বিজ্ঞাপন নীতিমালায় সম্মতি দিন।');
      return setStep(3);
    }
    void save(true);
  }

  async function save(submit: boolean) {
    setBusy(true); setErr(null);
    const body = {
      title: f.title, phone: f.phone, startDate: f.start, targetUrl: f.link.trim() === 'https://' ? '' : f.link.trim(), targets: f.targets, note: f.note || null,
      budget: needsQuote ? f.budget : null, quoteMonths: f.months, policyAccepted: f.policy, submit,
      lines: items.map((i) => ({ productCode: i.code, units: i.units, imageMediaId: images[i.code]?.id ?? null, altText: null }))
    };
    const r = initial ? await bff<AdReq>('PUT', `advertiser/requests/${initial.id}`, body) : await bff<AdReq>('POST', 'advertiser/requests', body);
    setBusy(false);
    if (!r.ok || !r.data) return setErr(r.message);
    if (submit) setSent(r.data); else onDone(r.data);
  }

  const toggleTarget = (id: string) => setF((x) => {
    if (id === 'all') return { ...x, targets: ['all'] };
    const set = x.targets.filter((t) => t !== 'all');
    const out = set.includes(id) ? set.filter((t) => t !== id) : [...set, id];
    return { ...x, targets: out.length ? out : ['all'] };
  });

  return (
    <main className="p-adv__main p-adv__main--wide" data-section="advertiser.new">
      <div className="p-adv__intro">
        <div>
          <h1>মুক্ত অক্ষরের পাঠকদের কাছে পৌঁছান</h1>
          <p>সাইটের ম্যাপে বিজ্ঞাপনের জায়গা বেছে নিন — নির্দিষ্ট মূল্য দেখুন, অথবা কোটেশন চান।</p>
        </div>
        <ol className="p-adv__steps" aria-label="ধাপ">
          {STEPS.map((label, i) => {
            const n = i + 1; const done = n < step || !!sent;
            return <li key={label} aria-current={n === step ? 'step' : undefined} className={n === step ? 'is-current' : done ? 'is-done' : ''}><span>{done ? '✓' : toBn(n)}</span>{label}</li>;
          })}
        </ol>
      </div>

      {initial?.reviewNote && initial.status === 'ChangesRequested' && <p className="p-adv__alert" role="status"><b>আমাদের দলের বার্তা:</b> {initial.reviewNote}</p>}

      <div className="p-adv__layout">
        <div className="p-adv__left">
          {step === 1 && (
            <section className="p-adv__panel fade" aria-labelledby="map-h">
              <div className="p-adv__panel-head">
                <h2 id="map-h">১. বিজ্ঞাপনের জায়গা বেছে নিন</h2>
                <div className="p-adv__seg" role="tablist" aria-label="পাতা">
                  {PAGES.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={page === id} onClick={() => { setPage(id); setFocus(FIRST[id]); }}>{label}</button>)}
                </div>
              </div>
              <ul className="p-adv__legend">
                <li><i className="is-free" />খালি</li><li><i className="is-chosen" />আপনার নির্বাচন</li><li><i className="is-booked" />বুকড (তারিখ অনুযায়ী)</li><li><i className="is-focus" />দেখছেন</li>
              </ul>
              <AdSlotMap products={products} currency={currency} page={page} chosen={items.map((i) => i.code)} focus={focus} onFocus={setFocus} />
            </section>
          )}

          {step === 2 && (
            <section className="p-adv__panel fade" aria-labelledby="det-h">
              <h2 id="det-h">২. ক্যাম্পেইনের বিস্তারিত ও বিজ্ঞাপনের ছবি</h2>
              <div className="p-adv__fields">
                <label>ব্র্যান্ড / প্রতিষ্ঠানের নাম<input className="c-input" value={account.businessName} readOnly aria-readonly="true" /></label>
                <label>ক্যাম্পেইনের নাম *<input id="ad-camp" className="c-input" maxLength={150} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="যেমন: শীতের চা উৎসব" /></label>
                <label>যোগাযোগকারী<input className="c-input" value={account.contactName} readOnly aria-readonly="true" /></label>
                <label>মোবাইল *<input id="ad-phone" className="c-input" type="tel" inputMode="tel" maxLength={30} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
                <label>শুরুর তারিখ *<input id="ad-start" className="c-input" type="date" min={today} value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></label>
                <label>ক্লিক করলে কোথায় যাবে *<input id="ad-link" className="c-input" type="url" maxLength={1000} value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://" /></label>
              </div>

              <fieldset className="p-adv__targets">
                <legend>কোন পাঠকদের কাছে দেখাবে</legend>
                <div>{TARGETS.map(([id, label]) => <button type="button" key={id} aria-pressed={f.targets.includes(id)} onClick={() => toggleTarget(id)}>{label}</button>)}</div>
              </fieldset>

              {fixedItems.length > 0 && (
                <div className="p-adv__uploads">
                  <span className="p-adv__label">বিজ্ঞাপনের ছবি <small>— প্রতিটি জায়গার মাপ অনুযায়ী</small></span>
                  <div className="p-adv__upload-grid">
                    {fixedItems.map((i) => {
                      const p = prod(i.code); const img = images[i.code];
                      return (
                        <label key={i.code} className={`p-adv__upload${img ? ' is-done' : ''}`}>
                          {img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img.url} alt="" /> : <span className="p-adv__upload-icon" aria-hidden="true">▣</span>}
                          <span className="p-adv__upload-title"><span className="p-adv__code">{i.code}</span>{p?.name}</span>
                          <small>{p?.size}</small>
                          <small className={img ? 'is-ok' : 'is-need'}>{img ? '✓ ছবি যোগ হয়েছে — বদলাতে ক্লিক করুন' : 'ছবি যোগ করুন'}</small>
                          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => void pick(i.code, e)} data-upload={i.code} />
                        </label>
                      );
                    })}
                  </div>
                  <small className="p-adv__hint">JPG, PNG, WebP বা GIF · সর্বোচ্চ ২ MB · ছবি না থাকলে আমাদের ডিজাইন দল বানিয়ে দিতে পারে (অতিরিক্ত খরচ)</small>
                </div>
              )}

              {needsQuote && (
                <div className="p-adv__quote-box">
                  <span className="p-adv__label">কোটেশনের জন্য তথ্য</span>
                  <div className="p-adv__fields">
                    <label>আনুমানিক বাজেট<select className="c-select" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })}>{BUDGETS.map((b) => <option key={b}>{b}</option>)}</select></label>
                    <label>কত দিনের জন্য<select className="c-select" value={f.months} onChange={(e) => setF({ ...f, months: Number(e.target.value) })}>{[1, 3, 6].map((m) => <option key={m} value={m}>{toBn(m)} মাস</option>)}</select></label>
                  </div>
                </div>
              )}

              <label className="p-adv__block-label">বিশেষ নির্দেশনা<textarea className="c-textarea" rows={3} maxLength={1000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="যেমন: শুধু কবিতা পাতায় দেখাতে চাই, ছবিতে বাংলা লেখা থাকবে…" /></label>
              <label className="p-adv__check"><input id="ad-policy" type="checkbox" checked={f.policy} onChange={(e) => setF({ ...f, policy: e.target.checked })} /><span>আমি বিজ্ঞাপন নীতিমালা পড়েছি। রাজনৈতিক প্রচারণা, জুয়া, মাদক, তামাক ও বিভ্রান্তিকর বিজ্ঞাপন গ্রহণযোগ্য নয় — প্রতিটি বিজ্ঞাপন প্রকাশের আগে পর্যালোচনা হবে।</span></label>
            </section>
          )}

          {step === 3 && !sent && (
            <section className="p-adv__panel fade" aria-labelledby="rev-h">
              <h2 id="rev-h">৩. যাচাই করে জমা দিন</h2>
              <dl className="p-adv__facts p-adv__facts--wide">
                <dt>ক্যাম্পেইন</dt><dd>{f.title} · {account.businessName}</dd>
                <dt>শুরু</dt><dd>{dayLabel(f.start)}</dd>
                <dt>লক্ষ্য পাঠক</dt><dd>{f.targets.map((t) => TARGET_SHORT[t]).join(', ')}</dd>
                <dt>জায়গা</dt><dd>{items.map((i) => `${i.code} ${prod(i.code)?.name ?? ''} (${unitText(i.units, prod(i.code)?.unit ?? 'week')})`).join(' · ')}</dd>
              </dl>
              <div className="p-adv__next">
                <b>এরপর কী হবে?</b>
                <span>১. আমাদের বিজ্ঞাপন দল অনুরোধ ও ছবি পর্যালোচনা করবে।</span>
                <span>২. নির্দিষ্ট মূল্যের জায়গার জন্য ইনভয়েস পাঠানো হবে; কোটেশনের জায়গার দাম আলাদাভাবে জানানো হবে।</span>
                <span>৩. পেমেন্ট নিশ্চিত হলে নির্ধারিত তারিখে বিজ্ঞাপন চালু হবে। (বিকাশ, নগদ বা ব্যাংক ট্রান্সফার)</span>
              </div>
              {account.status !== 'Verified' && <p className="p-adv__hint">আপনার ব্যবসার তথ্য এখনো যাচাই চলছে। অনুরোধ জমা দিতে পারবেন; ইনভয়েস যাচাই শেষ হওয়ার পর পাঠানো হবে।</p>}
            </section>
          )}

          {sent && (
            <section className="p-adv__panel p-adv__done fade">
              <span className="p-adv__tick" aria-hidden="true">✓</span>
              <h2>অনুরোধ জমা হয়েছে</h2>
              <p>অনুরোধ নম্বর <b>{sent.code}</b>। দুই কর্মদিবসের মধ্যে ইনভয়েস বা কোটেশন পাঠানো হবে — &quot;আমার অনুরোধ&quot; থেকে অবস্থা দেখতে পারবেন।</p>
              <button type="button" className="c-btn" onClick={() => onDone(sent)}>আমার অনুরোধ দেখুন</button>
            </section>
          )}
        </div>

        <aside className="p-adv__right" aria-label="নির্বাচন">
          {step === 1 && foc && (
            <section className="p-adv__panel fade" aria-labelledby="sd-h">
              <div className="p-adv__detail-head"><span className="p-adv__code">{foc.code}</span><h2 id="sd-h">{foc.name}</h2></div>
              <div className="p-adv__size">{foc.size}</div>
              <dl className="p-adv__facts">
                <dt>কোথায়</dt><dd>{foc.where}</dd>
                <dt>ডিভাইস</dt><dd>{foc.device}</dd>
                <dt>ফরম্যাট</dt><dd>{foc.format}</dd>
                <dt>পাওয়া যাবে</dt><dd className={foc.bookedUntil || off ? 'is-warn' : 'is-ok'}>{foc.soon ? 'শীঘ্রই' : !foc.active ? 'এখন বন্ধ' : foc.bookedUntil ? `বুকড · ${dayLabel(foc.bookedUntil)} পর্যন্ত, তারপর খালি` : 'এখনই খালি'}</dd>
              </dl>
              {fixed && foc && (
                <div className="p-adv__priceBox">
                  <div className="p-adv__row"><span>মূল্য</span><b>{money(foc.price, currency)} <small>/ {foc.unit === 'issue' ? 'সংখ্যা' : foc.unit === 'month' ? 'মাস' : 'সপ্তাহ'}</small></b></div>
                  <div className="p-adv__durations" role="group" aria-label="মেয়াদ">
                    {durations.map((w) => {
                      const d = discountPercent(card, w);
                      return <button type="button" key={w} aria-pressed={w === fw} onClick={() => setPending({ ...pending, [focus]: w })}>{unitText(w, foc.unit)}{d > 0 && <small>{toBn(d)}% ছাড়</small>}</button>;
                    })}
                  </div>
                  <div className="p-adv__row"><span>এই জায়গার মোট</span><b data-line-total>{money(lineTotal, currency)}</b></div>
                </div>
              )}
              {!fixed && !off && <div className="p-adv__quote-note"><b>কোটেশন সাপেক্ষ</b>এই জায়গার দাম ক্যাম্পেইনের ধরন ও সময়ের ওপর নির্ভর করে। যোগ করুন — আমাদের দল আপনাকে দাম জানাবে।</div>}
              <div className="p-adv__btns">
                <button type="button" className="c-btn" disabled={off} onClick={add} data-add>{off ? 'এখন পাওয়া যাবে না' : inBasket ? 'নির্বাচন হালনাগাদ করুন' : fixed ? 'নির্বাচনে যোগ করুন' : 'কোটেশনের জন্য যোগ করুন'}</button>
                {inBasket && <button type="button" className="c-btn c-btn--ghost" onClick={() => setItems((l) => l.filter((i) => i.code !== focus))}>সরান</button>}
              </div>
            </section>
          )}

          <section className="p-adv__panel" aria-labelledby="bk-h">
            <h2 id="bk-h">আপনার নির্বাচন <span className="p-adv__count">{toBn(items.length)}</span></h2>
            {items.length === 0 && <p className="p-adv__hint">ম্যাপ থেকে একটি জায়গা বেছে নিন।</p>}
            <ul className="p-adv__basket">
              {totals.lines.map((l) => {
                const p = prod(l.code);
                return (
                  <li key={l.code}>
                    <span className="p-adv__code">{l.code}</span>
                    <span><b>{p?.name}</b><small>{l.quote ? 'মেয়াদ ও দাম আলোচনা সাপেক্ষে' : `${unitText(l.units, p?.unit ?? 'week')} · ${money(p?.price, currency)}/${p?.unit === 'issue' ? 'সংখ্যা' : 'সপ্তাহ'}`}</small></span>
                    <span className={l.quote ? 'is-quote' : ''}>{l.quote ? 'কোটেশন' : money(l.gross - l.discount, currency)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="p-adv__sum">
              <dt>উপমোট</dt><dd>{money(totals.sub, currency)}</dd>
              <dt>দীর্ঘমেয়াদি ছাড়</dt><dd>− {money(totals.disc, currency)}</dd>
              <dt>ভ্যাট ({toBn(card?.vatPercent ?? 0)}%)</dt><dd>{money(totals.vat, currency)}</dd>
              <dt className="is-total">আনুমানিক মোট</dt><dd className="is-total" data-total>{money(totals.total, currency)}</dd>
            </dl>
            {needsQuote && <p className="p-adv__hint">+ {toBn(totals.quotes)}টি জায়গা কোটেশন সাপেক্ষ — দাম পরে জানানো হবে</p>}
            {err && <p className="c-field__error" role="alert">{err}</p>}
            {!sent && (
              <div className="p-adv__btns">
                {step > 1 && <button type="button" className="c-btn c-btn--ghost" onClick={() => { setErr(null); setStep(step - 1); }} aria-label="আগের ধাপ">←</button>}
                <button type="button" className="c-btn" disabled={busy} onClick={next} data-next>{busy ? 'অপেক্ষা করুন…' : step === 1 ? 'পরের ধাপ →' : step === 2 ? 'যাচাই করুন →' : 'অনুরোধ জমা দিন'}</button>
              </div>
            )}
            {!sent && step > 1 && items.length > 0 && <button type="button" className="c-btn c-btn--ghost p-adv__draft" disabled={busy || f.title.trim().length < 2} onClick={() => void save(false)}>খসড়া রাখুন</button>}
            {!sent && <button type="button" className="p-adv__linkbtn" onClick={onCancel}>বাতিল</button>}
          </section>
          <p className="p-adv__help">বড় ক্যাম্পেইন বা কাস্টম প্যাকেজ চান? কোটেশনের জায়গা যোগ করুন — আমাদের বিজ্ঞাপন দল আলাদা প্রস্তাব পাঠাবে।</p>
        </aside>
      </div>
    </main>
  );
}
