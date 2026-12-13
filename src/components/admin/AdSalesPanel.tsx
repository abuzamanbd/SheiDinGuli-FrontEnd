'use client';

import { useCallback, useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { toBn } from '@/lib/bn';
import {
  ADV_STATUS, METHODS, PAY_STATUS, TARGET_SHORT, UNIT_WORD, dayLabel, money, shortDay, unitText,
  type Account, type AdReq, type RateCard, type Schedule, type Summary
} from '@/lib/advertiser';
import { StatusChip } from '../advertiser/RequestsView';

type Tab = 'requests' | 'rates' | 'schedule' | 'advertisers';
type Msg = { text: string; err: boolean } | null;

const CHIPS: [string, string, (r: AdReq) => boolean][] = [
  ['all', 'সব', () => true],
  ['new', 'নতুন', (r) => r.status === 'Submitted' && !r.needsQuote],
  ['quote', 'কোটেশন চাওয়া', (r) => r.status === 'Submitted' && r.needsQuote],
  ['sent', 'কোটেশন পাঠানো', (r) => r.status === 'Quoted'],
  ['pay', 'পেমেন্ট বাকি', (r) => r.status === 'Accepted' || r.status === 'PaymentSubmitted'],
  ['live', 'চলমান', (r) => r.status === 'Live'],
  ['other', 'অন্যান্য', (r) => ['Finished', 'Rejected', 'Cancelled', 'ChangesRequested'].includes(r.status)]
];
const rowAction = (r: AdReq) => r.status === 'Submitted' ? (r.needsQuote ? 'কোটেশন দিন' : 'পর্যালোচনা') : r.status === 'Quoted' ? 'দেখুন' : r.status === 'Accepted' ? 'মনে করিয়ে দিন' : r.status === 'PaymentSubmitted' ? 'পেমেন্ট দেখুন' : r.status === 'Live' ? 'রিপোর্ট' : 'দেখুন';

/** Selling ads: review requests and payments, set prices, see bookings, verify advertisers. */
export function AdSalesPanel() {
  const [tab, setTab] = useState<Tab>('requests');
  const [msg, setMsg] = useState<Msg>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => { void bff<Summary>('GET', 'admin/ads/summary').then((r) => setSummary(r.data)); }, [version]);

  const stats = summary && [
    { label: 'নতুন অনুরোধ', value: toBn(summary.newRequests), note: summary.missingImages ? `${toBn(summary.missingImages)}টিতে ছবি বাকি` : 'সব ছবি আছে', color: '#d7263d' },
    { label: 'কোটেশন অপেক্ষমাণ', value: toBn(summary.quoteWaiting), note: summary.quoteWaiting ? `সবচেয়ে পুরোনো ${toBn(summary.oldestQuoteDays)} দিন` : 'কিছু বাকি নেই', color: '#3f4ba8' },
    { label: 'চলমান বিজ্ঞাপন', value: toBn(summary.live), note: `${toBn(summary.liveCapacity)}টি জায়গার মধ্যে`, color: '#006a4e' },
    { label: 'এই মাসের আয়', value: money(summary.monthRevenue, summary.currency), note: `বকেয়া ${money(summary.outstanding, summary.currency)}`, color: '#f4b000' }
  ];

  return (
    <section className="c-catalog a-sales" data-section="admin.sales">
      <div className="c-catalog__head"><div><h2>বিজ্ঞাপন ব্যবস্থাপনা</h2><small>অনুরোধ পর্যালোচনা, কোটেশন পাঠানো, জায়গা ও মূল্য নির্ধারণ।</small></div></div>
      {stats && (
        <div className="a-sales__stats">
          {stats.map((s) => <div className="a-sales__stat" key={s.label}><span><i style={{ background: s.color }} />{s.label}</span><b>{s.value}</b><small>{s.note}</small></div>)}
        </div>
      )}
      <div className="a-sales__tabs" role="tablist" aria-label="বিজ্ঞাপন বিভাগ">
        {([['requests', 'অনুরোধ'], ['rates', 'জায়গা ও মূল্য'], ['schedule', 'বুকিং সময়সূচি'], ['advertisers', 'বিজ্ঞাপনদাতা']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setMsg(null); }}>{l}</button>
        ))}
      </div>
      {msg && <p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role="status">{msg.text}</p>}
      {tab === 'requests' && <Requests setMsg={setMsg} refresh={refresh} version={version} />}
      {tab === 'rates' && <Rates setMsg={setMsg} refresh={refresh} />}
      {tab === 'schedule' && <Calendar version={version} />}
      {tab === 'advertisers' && <Advertisers setMsg={setMsg} refresh={refresh} />}
    </section>
  );
}

// ------------------------------------------------------------------ requests

function Requests({ setMsg, refresh, version }: { setMsg: (m: Msg) => void; refresh: () => void; version: number }) {
  const [list, setList] = useState<AdReq[] | null>(null);
  const [chip, setChip] = useState('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const load = useCallback(async () => { const r = await bff<AdReq[]>('GET', 'admin/ad-requests'); setList(r.data ?? []); }, []);
  useEffect(() => { void load(); }, [load, version]);

  const pred = CHIPS.find((c) => c[0] === chip)![2];
  const shown = (list ?? []).filter(pred);
  const cur = list?.find((r) => r.id === openId) ?? null;
  const upsert = (r: AdReq) => { setList((l) => (l ?? []).map((x) => (x.id === r.id ? r : x))); refresh(); };

  return (
    <>
      <div className="a-sales__chips">{CHIPS.map(([id, label, p]) => <button type="button" key={id} aria-pressed={chip === id} onClick={() => setChip(id)}>{label}<span>{toBn((list ?? []).filter(p).length)}</span></button>)}</div>
      {list === null ? <p>লোড হচ্ছে…</p> : shown.length === 0 ? <p>এখানে কিছু নেই।</p> : (
        <div className="p-adv__tablewrap">
          <table className="p-adv__table">
            <thead><tr><th scope="col">বিজ্ঞাপনদাতা ও ক্যাম্পেইন</th><th scope="col">জায়গা</th><th scope="col">শুরু</th><th scope="col">মূল্য</th><th scope="col">অবস্থা</th><th scope="col">কাজ</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} data-req={r.code}>
                  <td><b>{r.advertiserName}</b><small>{r.title} · {r.code}</small></td>
                  <td><div className="a-sales__tags">{r.lines.map((l) => <span key={l.id} className={l.isQuote ? 'is-quote' : ''}>{l.productCode}</span>)}</div></td>
                  <td>{shortDay(r.startDate)}</td>
                  <td>{r.needsQuote && r.quoteAmount == null ? `${money(r.total, r.currency)} + কোটেশন` : money(r.total, r.currency)}</td>
                  <td><StatusChip status={r.status} /></td>
                  <td><button type="button" className={`c-btn${r.status === 'Submitted' || r.status === 'PaymentSubmitted' ? '' : ' c-btn--ghost'}`} onClick={() => setOpenId(r.id)}>{rowAction(r)}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {cur && <Drawer req={cur} onClose={() => setOpenId(null)} onChange={upsert} setMsg={setMsg} reload={() => { void load(); refresh(); }} />}
    </>
  );
}

function Drawer({ req, onClose, onChange, setMsg, reload }: { req: AdReq; onClose: () => void; onChange: (r: AdReq) => void; setMsg: (m: Msg) => void; reload: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [quote, setQuote] = useState({ amount: req.quoteAmount ? String(req.quoteAmount) : '', days: '7', note: req.quoteNote ?? '' });
  const [reason, setReason] = useState('');
  const [note, setNote] = useState(req.staffNote ?? '');

  async function run(path: string, body: object | undefined, ok: string, method: 'POST' | 'PUT' = 'POST') {
    setBusy(true); setErr(null);
    const r = await bff<AdReq>(method, path, body);
    setBusy(false);
    if (r.ok && r.data) { onChange(r.data); setMsg({ text: ok, err: false }); } else setErr(r.message ?? 'কাজটি করা যায়নি।');
  }
  async function verify() {
    setBusy(true); setErr(null);
    const r = await bff('PUT', `admin/advertisers/${req.advertiserId}/status`, { status: 'Verified', note: null });
    setBusy(false);
    if (r.ok) { setMsg({ text: 'বিজ্ঞাপনদাতা যাচাইকৃত হয়েছেন।', err: false }); reload(); } else setErr(r.message ?? 'কাজটি করা যায়নি।');
  }

  const s = req.status;
  const quotable = req.needsQuote && (s === 'Submitted' || s === 'Quoted');
  const approvable = !req.needsQuote && s === 'Submitted';
  const manual = req.lines.filter((l) => l.manual);
  const base = `admin/ad-requests/${req.id}`;

  return (
    <div className="a-sales__veil" onClick={onClose} role="presentation">
      <div className="a-sales__drawer" role="dialog" aria-modal="true" aria-labelledby="dr-h" onClick={(e) => e.stopPropagation()} data-drawer={req.code}>
        <header>
          <span className="a-sales__initial">{req.advertiserName.slice(0, 1)}</span>
          <div><small>{req.code}{req.submittedAtUtc ? ` · জমা ${dayLabel(req.submittedAtUtc.slice(0, 10))}` : ''}</small><h2 id="dr-h">{req.title}</h2><small>{req.advertiserName} · {req.contactName} · {req.phone}</small></div>
          <button type="button" className="c-btn c-btn--ghost" aria-label="বন্ধ করুন" onClick={onClose}>✕</button>
        </header>

        <section>
          <h3>অনুরোধ করা জায়গা</h3>
          <ul className="p-adv__basket">
            {req.lines.map((l) => (
              <li key={l.id}><span className="p-adv__code">{l.productCode}</span><span><b>{l.productName}</b><small>{dayLabel(l.startDate)} – {dayLabel(l.endDate)} · {unitText(l.units, l.unit)}</small></span><span className={l.isQuote ? 'is-quote' : ''}>{l.isQuote ? 'কোটেশন' : money(l.net, req.currency)}</span></li>
            ))}
          </ul>
          <dl className="p-adv__sum">
            <dt>উপমোট</dt><dd>{money(req.subtotal, req.currency)}</dd><dt>ছাড়</dt><dd>− {money(req.discount, req.currency)}</dd>
            {req.needsQuote && <><dt>কোটেশনের জায়গা</dt><dd>{req.quoteAmount != null ? money(req.quoteAmount, req.currency) : '—'}</dd></>}
            <dt>ভ্যাট ({toBn(req.vatPercent)}%)</dt><dd>{money(req.vat, req.currency)}</dd><dt className="is-total">মোট</dt><dd className="is-total">{money(req.total, req.currency)}</dd>
          </dl>
          <dl className="p-adv__facts p-adv__facts--wide">
            <dt>লিংক</dt><dd><a href={req.targetUrl} target="_blank" rel="noreferrer noopener nofollow">{req.targetUrl}</a></dd>
            <dt>পাঠক</dt><dd>{req.targets.map((t) => TARGET_SHORT[t] ?? t).join(', ')}</dd>
            {req.budget && <><dt>বাজেট</dt><dd>{req.budget} · {toBn(req.quoteMonths)} মাস</dd></>}
            {req.note && <><dt>নির্দেশনা</dt><dd>{req.note}</dd></>}
          </dl>
          {manual.length > 0 && <p className="a-sales__manual">{manual.map((l) => l.productCode).join(', ')} — এই জায়গাগুলো সাইটে নিজে নিজে বসে না; পেমেন্টের পর দল হাতে ব্যবস্থা করবে।</p>}
        </section>

        <section>
          <h3>ছবি ও যাচাই</h3>
          <div className="a-sales__pics">{req.lines.filter((l) => l.imageUrl).map((l) => /* eslint-disable-next-line @next/next/no-img-element */ <figure key={l.id}><img src={l.imageUrl!} alt={l.productName} />{l.productCode}</figure>)}</div>
          <ul className="a-sales__checks">{req.checks.map((k) => <li key={k.label}><span className={k.ok ? '' : 'is-bad'}>{k.ok ? '✓' : '!'}</span>{k.label}</li>)}</ul>
          {req.advertiserStatus !== 'Verified' && <button type="button" className="c-btn" disabled={busy} onClick={verify}>ব্যবসা যাচাই করুন ({ADV_STATUS[req.advertiserStatus] ?? req.advertiserStatus})</button>}
        </section>

        {quotable && (
          <section>
            <h3>কোটেশন তৈরি করুন</h3>
            <div className="p-adv__fields">
              <label>কোটেশনের জায়গার দাম ({req.currency}, ভ্যাট ছাড়া)<input className="c-input" type="number" min="1" step="any" value={quote.amount} onChange={(e) => setQuote({ ...quote, amount: e.target.value })} /></label>
              <label>কোটেশনের মেয়াদ<select className="c-select" value={quote.days} onChange={(e) => setQuote({ ...quote, days: e.target.value })}>{[7, 14, 30].map((d) => <option key={d} value={d}>{toBn(d)} দিন</option>)}</select></label>
            </div>
            <label className="p-adv__block-label">বিজ্ঞাপনদাতার জন্য বার্তা<textarea className="c-textarea" rows={2} maxLength={500} value={quote.note} onChange={(e) => setQuote({ ...quote, note: e.target.value })} /></label>
          </section>
        )}

        {req.payments.length > 0 && (
          <section>
            <h3>পেমেন্ট</h3>
            <ul className="p-adv__basket">{req.payments.map((p) => (
              <li key={p.id}>
                <span className="p-adv__code">{p.receiptNo}</span>
                <span><b>{money(p.amount, p.currency)} · {METHODS.find(([k]) => k === p.method)?.[1] ?? p.method}</b><small>আইডি: {p.reference ?? '—'} · {PAY_STATUS[p.status] ?? p.status}</small></span>
                {p.status === 'Pending' ? (
                  <span className="c-catalog__btns">
                    <button type="button" className="c-btn" disabled={busy} onClick={async () => { setBusy(true); setErr(null); const r = await bff<AdReq>('POST', `admin/ad-payments/${p.id}/confirm`, {}); setBusy(false); if (r.ok && r.data) { onChange(r.data); setMsg({ text: 'পেমেন্ট নিশ্চিত — বিজ্ঞাপন চালু/নির্ধারিত হয়েছে।', err: false }); } else setErr(r.message ?? 'কাজটি করা যায়নি।'); }}>নিশ্চিত করুন</button>
                    <button type="button" className="c-btn c-btn--ghost" disabled={busy} onClick={async () => { setBusy(true); setErr(null); const r = await bff<AdReq>('POST', `admin/ad-payments/${p.id}/fail`, { reason: reason || 'ট্রানজেকশন পাওয়া যায়নি' }); setBusy(false); if (r.ok && r.data) { onChange(r.data); setMsg({ text: 'পেমেন্ট পাওয়া যায়নি বলে জানানো হয়েছে।', err: false }); } else setErr(r.message ?? 'কাজটি করা যায়নি।'); }}>পাওয়া যায়নি</button>
                  </span>
                ) : <span />}
              </li>
            ))}</ul>
          </section>
        )}

        <section>
          <label className="p-adv__block-label">অভ্যন্তরীণ নোট <small>(বিজ্ঞাপনদাতা দেখবেন না)</small><textarea className="c-textarea" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (req.staffNote ?? '') && void run(`${base}/note`, { reason: note }, 'নোট সংরক্ষিত হয়েছে।', 'PUT')} /></label>
          {['Submitted', 'Quoted', 'ChangesRequested', 'Accepted', 'PaymentSubmitted'].includes(s) && <label className="p-adv__block-label">কারণ / বার্তা (পরিবর্তন চাইলে বা বাতিল করলে বিজ্ঞাপনদাতাকে দেখানো হবে)<input className="c-input" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></label>}
          {err && <p className="c-field__error" role="alert">{err}</p>}
        </section>

        <footer>
          {approvable && <button type="button" className="c-btn" disabled={busy} onClick={() => run(`${base}/approve`, undefined, 'অনুমোদন হয়েছে — ইনভয়েস পাঠানো হয়েছে।')} data-act="approve">অনুমোদন ও ইনভয়েস পাঠান</button>}
          {quotable && <button type="button" className="c-btn" disabled={busy || !Number(quote.amount)} onClick={() => run(`${base}/quote`, { amount: Number(quote.amount), validDays: Number(quote.days), note: quote.note || null }, 'কোটেশন পাঠানো হয়েছে।')} data-act="quote">{s === 'Quoted' ? 'কোটেশন হালনাগাদ করুন' : 'কোটেশন পাঠান'}</button>}
          {['Submitted', 'Quoted'].includes(s) && <button type="button" className="c-btn c-btn--ghost" disabled={busy} onClick={() => run(`${base}/changes`, { reason }, 'পরিবর্তন চাওয়া হয়েছে।')} data-act="changes">পরিবর্তন চান</button>}
          {['Submitted', 'Quoted', 'ChangesRequested', 'Accepted', 'PaymentSubmitted'].includes(s) && <button type="button" className="c-btn c-btn--ghost" disabled={busy} onClick={() => run(`${base}/reject`, { reason }, 'অনুরোধ বাতিল করা হয়েছে।')} data-act="reject">বাতিল</button>}
        </footer>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ prices

interface RateRow { code: string; mode: 'fixed' | 'quote'; price: string; active: boolean }

function Rates({ setMsg, refresh }: { setMsg: (m: Msg) => void; refresh: () => void }) {
  const [card, setCard] = useState<RateCard | null>(null);
  const [rows, setRows] = useState<RateRow[]>([]);
  const [top, setTop] = useState({ currency: 'BDT', vat: '15', note: '' });
  const [tiers, setTiers] = useState<{ minUnits: string; percent: string }[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await bff<RateCard>('GET', 'public/ads/ratecard');
    const c = r.data; setCard(c);
    if (!c) return;
    setRows(c.products.map((p) => ({ code: p.code, mode: p.mode, price: p.price ? String(p.price) : '', active: p.active })));
    setTop({ currency: c.currency, vat: String(c.vatPercent), note: c.note ?? '' });
    setTiers(c.discounts.map((d) => ({ minUnits: String(d.minUnits), percent: String(d.percent) })));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const patch = (code: string, p: Partial<RateRow>) => setRows((l) => l.map((r) => (r.code === code ? { ...r, ...p } : r)));

  async function save() {
    setBusy(true);
    const r = await bff('PUT', 'admin/ads/ratecard', {
      currency: top.currency, note: top.note || null, vatPercent: Number(top.vat) || 0,
      discounts: tiers.filter((t) => t.minUnits && t.percent).map((t) => ({ minUnits: Number(t.minUnits), percent: Number(t.percent) })),
      products: rows.map((x) => ({ code: x.code, mode: x.mode, price: x.mode === 'fixed' ? Number(x.price) || null : null, active: x.active }))
    });
    setBusy(false);
    if (r.ok) { setMsg({ text: 'মূল্য সংরক্ষিত হয়েছে। নতুন অনুরোধে প্রযোজ্য হবে; চলমান বুকিং আগের দামেই থাকবে।', err: false }); void load(); refresh(); } else setMsg({ text: r.message ?? 'সংরক্ষণ করা যায়নি।', err: true });
  }

  if (!card) return <p>লোড হচ্ছে…</p>;
  return (
    <>
      <p className="a-sales__note">মূল্য বদলালে নতুন অনুরোধে প্রযোজ্য হবে; চলমান বুকিং আগের দামেই থাকবে।</p>
      <div className="a-sales__rates">
        <label>মুদ্রা<select className="c-select" value={top.currency} onChange={(e) => setTop({ ...top, currency: e.target.value })}><option value="BDT">BDT (৳)</option><option value="INR">INR (₹)</option></select></label>
        <label>ভ্যাট (%)<input className="c-input" type="number" min="0" max="30" step="any" value={top.vat} onChange={(e) => setTop({ ...top, vat: e.target.value })} /></label>
      </div>
      <div className="a-sales__tiers">
        <b>দীর্ঘমেয়াদি ছাড়:</b>
        {tiers.map((t, i) => (
          <span key={i}>
            <input className="c-input" type="number" min="2" max="52" aria-label="ন্যূনতম মেয়াদ" value={t.minUnits} onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, minUnits: e.target.value } : x)))} /> সপ্তাহে{' '}
            <input className="c-input" type="number" min="1" max="90" aria-label="ছাড় শতাংশ" value={t.percent} onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, percent: e.target.value } : x)))} /> %{' '}
            <button type="button" className="c-btn c-btn--ghost" onClick={() => setTiers(tiers.filter((_, j) => j !== i))} aria-label="ছাড়ের লাইন মুছুন">✕</button>
          </span>
        ))}
        {tiers.length < 6 && <button type="button" className="c-btn c-btn--ghost" onClick={() => setTiers([...tiers, { minUnits: '', percent: '' }])}>+ ছাড় যোগ</button>}
      </div>
      <div className="p-adv__tablewrap">
        <table className="p-adv__table">
          <thead><tr><th scope="col">জায়গা</th><th scope="col">মাপ</th><th scope="col">মূল্য নির্ধারণ</th><th scope="col">মূল্য</th><th scope="col">সক্রিয়</th></tr></thead>
          <tbody>
            {card.products.map((p) => {
              const r = rows.find((x) => x.code === p.code); if (!r) return null;
              return (
                <tr key={p.code} data-product={p.code}>
                  <td><span className="p-adv__code">{p.code}</span> <b style={{ display: 'inline' }}>{p.name}</b>{p.manual && <small> · হাতে বসাতে হয়</small>}</td>
                  <td>{p.size}</td>
                  <td><div className="a-sales__mode" role="radiogroup" aria-label={`${p.name} — মূল্য নির্ধারণের ধরন`}>
                    <button type="button" role="radio" aria-checked={r.mode === 'fixed'} onClick={() => patch(p.code, { mode: 'fixed' })}>নির্দিষ্ট</button>
                    <button type="button" role="radio" aria-checked={r.mode === 'quote'} onClick={() => patch(p.code, { mode: 'quote' })}>কোটেশন</button>
                  </div></td>
                  <td>{r.mode === 'fixed' ? <span className="a-sales__price"><input className="c-input" type="number" min="1" step="any" aria-label={`${p.name} — মূল্য`} value={r.price} onChange={(e) => patch(p.code, { price: e.target.value })} /> / {UNIT_WORD[p.unit]}</span> : <small>প্রতিটি অনুরোধে আলাদা দাম</small>}</td>
                  <td><button type="button" role="switch" className="a-sales__switch" aria-checked={r.active} aria-label={`${p.name} চালু/বন্ধ`} disabled={p.soon} onClick={() => patch(p.code, { active: !r.active })}><i /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <label className="p-adv__block-label" style={{ marginTop: 12 }}>পেমেন্টের নির্দেশনা (বিজ্ঞাপনদাতারা ইনভয়েসের সাথে দেখবেন — যেমন বিকাশ/নগদ নম্বর, ব্যাংকের তথ্য)
        <textarea className="c-textarea" rows={3} maxLength={500} value={top.note} onChange={(e) => setTop({ ...top, note: e.target.value })} /></label>
      <div className="c-catalog__btns" style={{ marginTop: 12 }}>
        <button type="button" className="c-btn c-btn--ghost" onClick={() => void load()}>বাতিল</button>
        <button type="button" className="c-btn" disabled={busy} onClick={save} data-act="save-rates">মূল্য সংরক্ষণ করুন</button>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ calendar

function Calendar({ version }: { version: number }) {
  const [sch, setSch] = useState<Schedule | null>(null);
  useEffect(() => { void bff<Schedule>('GET', 'admin/ads/schedule').then((r) => setSch(r.data)); }, [version]);
  if (!sch) return <p>লোড হচ্ছে…</p>;
  const t0 = new Date(`${sch.weeks[0]}T00:00:00Z`).getTime();
  const col = (iso: string) => Math.floor((new Date(`${iso}T00:00:00Z`).getTime() - t0) / (7 * 86400000));
  const rows = sch.rows.filter((r) => r.bookings.length > 0 || !['C1', 'S1'].includes(r.code));
  return (
    <section aria-label="বুকিং সময়সূচি">
      <div className="c-catalog__head"><h3>বুকিং সময়সূচি · {shortDay(sch.weeks[0])} – {shortDay(sch.weeks[5])}</h3>
        <span className="a-sales__legend"><span><i className="is-live" />চলমান</span><span><i className="is-pay" />নিশ্চিত / পেমেন্ট বাকি</span><span><i className="is-req" />নতুন অনুরোধ</span></span></div>
      <div className="a-sales__cal">
        <div className="a-sales__grid" role="table" aria-label="সপ্তাহভিত্তিক বুকিং">
          <span className="a-sales__gh" style={{ gridRow: 1, gridColumn: 1 }}>জায়গা</span>
          {sch.weeks.map((w, i) => <span key={w} className={`a-sales__gh${i === 0 ? ' is-now' : ''}`} style={{ gridRow: 1, gridColumn: i + 2 }}>{shortDay(w)}{i === 0 ? ' · চলতি' : ''}</span>)}
          {rows.map((r, ri) => (
            <div key={r.code} style={{ display: 'contents' }}>
              <span className="a-sales__gr" style={{ gridRow: ri + 2, gridColumn: 1 }}><span className="p-adv__code">{r.code}</span>{r.name}</span>
              {sch.weeks.map((w, i) => <span key={w} className="a-sales__gc" aria-hidden="true" style={{ gridRow: ri + 2, gridColumn: i + 2 }} />)}
              {r.bookings.map((b) => {
                const a = Math.max(0, col(b.start)); const z = Math.min(5, col(b.end));
                return <button type="button" key={b.requestId + b.start} className={`a-sales__bk is-${b.kind}`} style={{ gridRow: ri + 2, gridColumn: `${a + 2} / ${z + 3}` }} title={b.code}>{b.label}</button>;
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ advertisers

function Advertisers({ setMsg, refresh }: { setMsg: (m: Msg) => void; refresh: () => void }) {
  const [filter, setFilter] = useState('Pending');
  const [list, setList] = useState<Account[] | null>(null);
  const [note, setNote] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const r = await bff<Account[]>('GET', `admin/advertisers?status=${filter}`);
    setList(r.data ?? []);
  }, [filter]);
  useEffect(() => { void load(); }, [load]);

  async function setStatus(a: Account, status: string) {
    const r = await bff('PUT', `admin/advertisers/${a.id}/status`, { status, note: note[a.id] || null });
    if (r.ok) { setMsg({ text: 'সংরক্ষিত হয়েছে।', err: false }); await load(); refresh(); } else setMsg({ text: r.message ?? 'কাজটি করা যায়নি।', err: true });
  }
  return (
    <>
      <div className="a-sales__chips">
        {[['', 'সব'], ['Pending', 'যাচাইয়ের অপেক্ষায়'], ['Verified', 'যাচাইকৃত'], ['Rejected', 'যাচাই হয়নি'], ['Suspended', 'স্থগিত']].map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
      </div>
      {list === null ? <p>লোড হচ্ছে…</p> : list.length === 0 ? <p>কেউ নেই।</p> : (
        <ul className="c-catalog__list">{list.map((a) => (
          <li key={a.id} className="c-catalog__row">
            <div className="c-catalog__name"><b>{a.businessName}</b><small>{a.contactName} · {a.phone}{a.website ? ` · ${a.website}` : ''} · অ্যাকাউন্ট: {a.ownerName ?? '—'} · {ADV_STATUS[a.status] ?? a.status}</small></div>
            <input className="c-input" style={{ maxWidth: 200 }} placeholder="নোট (ঐচ্ছিক)" maxLength={500} value={note[a.id] ?? ''} onChange={(e) => setNote({ ...note, [a.id]: e.target.value })} />
            <div className="c-catalog__btns">
              {a.status !== 'Verified' && <button type="button" className="c-btn" onClick={() => setStatus(a, 'Verified')}>যাচাই করুন</button>}
              {a.status === 'Pending' && <button type="button" className="c-btn c-btn--ghost" onClick={() => setStatus(a, 'Rejected')}>বাতিল</button>}
              {a.status === 'Verified' && <button type="button" className="c-btn c-btn--ghost" onClick={() => setStatus(a, 'Suspended')}>স্থগিত</button>}
            </div>
          </li>
        ))}</ul>
      )}
    </>
  );
}
