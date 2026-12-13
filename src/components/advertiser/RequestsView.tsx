'use client';

import { useState } from 'react';
import { bff } from '@/lib/bff';
import { toBn } from '@/lib/bn';
import { METHODS, PAY_STATUS, REQ_STATUS, TARGET_SHORT, dayLabel, money, shortDay, unitText, type AdReq, type RateCard } from '@/lib/advertiser';

const ACTION: Record<string, string> = { Draft: 'সম্পাদনা', ChangesRequested: 'সম্পাদনা', Submitted: 'বিস্তারিত', Quoted: 'কোটেশন দেখুন', Accepted: 'পেমেন্ট করুন', PaymentSubmitted: 'বিস্তারিত', Live: 'রিপোর্ট দেখুন', Finished: 'ইনভয়েস', Rejected: 'বিস্তারিত', Cancelled: 'বিস্তারিত' };
const PRIMARY = ['Quoted', 'Accepted', 'ChangesRequested'];
const CANCELLABLE = ['Draft', 'Submitted', 'Quoted', 'Accepted', 'ChangesRequested'];

export function StatusChip({ status }: { status: string }) {
  const s = REQ_STATUS[status] ?? { label: status, tone: 'grey' as const };
  return <span className={`p-adv__chip is-${s.tone}`}><i />{s.label}</span>;
}

/** "আমার অনুরোধ": the table of the advertiser's requests, with the running results and what is still unpaid. */
export function RequestList({ reqs, onOpen, onNew }: { reqs: AdReq[]; onOpen: (r: AdReq) => void; onNew: () => void }) {
  const live = reqs.filter((r) => r.status === 'Live');
  const imp = live.reduce((n, r) => n + r.impressions, 0);
  const clk = live.reduce((n, r) => n + r.clicks, 0);
  const due = reqs.filter((r) => r.status === 'Accepted');
  const owed = due.reduce((n, r) => n + r.total, 0);
  return (
    <main className="p-adv__main p-adv__main--wide fade" data-section="advertiser.requests">
      <div className="c-catalog__head"><h1 className="p-adv__h1">আমার বিজ্ঞাপন অনুরোধ</h1><button type="button" className="c-btn" onClick={onNew}>+ নতুন বিজ্ঞাপন</button></div>
      {reqs.length === 0 ? <p className="p-adv__empty">এখনো কোনো অনুরোধ নেই। &quot;নতুন বিজ্ঞাপন&quot; থেকে শুরু করুন।</p> : (
        <div className="p-adv__tablewrap">
          <table className="p-adv__table">
            <thead><tr><th scope="col">অনুরোধ</th><th scope="col">জায়গা</th><th scope="col">সময়</th><th scope="col">মূল্য</th><th scope="col">অবস্থা</th><th scope="col">কাজ</th></tr></thead>
            <tbody>
              {reqs.map((r) => (
                <tr key={r.id} data-req={r.code}>
                  <td><b>{r.title}</b><small>{r.code}</small></td>
                  <td>{r.lines.map((l) => l.productCode).join(', ')}</td>
                  <td>{shortDay(r.startDate)} – {shortDay(r.endDate)}</td>
                  <td>{r.needsQuote && r.status !== 'Accepted' && r.status !== 'Live' && r.status !== 'Finished' ? `${money(r.total, r.currency)} + কোটেশন` : money(r.total, r.currency)}</td>
                  <td><StatusChip status={r.status} /></td>
                  <td><button type="button" className={`c-btn${PRIMARY.includes(r.status) ? '' : ' c-btn--ghost'}`} onClick={() => onOpen(r)}>{ACTION[r.status] ?? 'বিস্তারিত'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="p-adv__cards">
        <div className="p-adv__stat"><span>চলমান বিজ্ঞাপনের প্রদর্শন</span><b>{toBn(imp.toLocaleString('en-IN'))}</b><small>ক্লিক {toBn(clk)} · CTR {imp ? toBn(((clk / imp) * 100).toFixed(1)) : '০'}%</small></div>
        <div className="p-adv__stat"><span>বকেয়া পেমেন্ট</span><b className={owed ? 'is-due' : ''}>{money(owed, reqs[0]?.currency)}</b><small>{due.length ? `ইনভয়েস ${due.map((r) => r.invoiceNo).join(', ')}` : 'কিছু বাকি নেই'}</small></div>
      </div>
    </main>
  );
}

/** One request in full: places, price, invoice, quote to accept, payment form, receipts, results. */
export function RequestDetail({ req, card, onChange, onBack, onEdit }: { req: AdReq; card: RateCard | null; onChange: (r: AdReq) => void; onBack: () => void; onEdit: (r: AdReq) => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);
  const [pay, setPay] = useState({ method: 'bkash', reference: '' });

  async function act(path: string, body?: object, ok?: string) {
    setBusy(true); setMsg(null);
    const r = await bff<AdReq>('POST', `advertiser/requests/${req.id}/${path}`, body);
    setBusy(false);
    if (r.ok && r.data) { onChange(r.data); if (ok) setMsg({ text: ok, err: false }); } else setMsg({ text: r.message ?? 'কাজটি করা যায়নি।', err: true });
  }

  const s = req.status;
  const final = ['Accepted', 'PaymentSubmitted', 'Paid', 'Live', 'Finished'].includes(s);
  return (
    <main className="p-adv__main fade" data-section="advertiser.detail">
      <button type="button" className="c-btn c-btn--ghost" onClick={onBack}>← সব অনুরোধ</button>
      <div className="c-catalog__head"><div><h1 className="p-adv__h1">{req.title}</h1><small className="p-adv__code-line">{req.code}</small></div><StatusChip status={s} /></div>
      {msg && <p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role="status">{msg.text}</p>}
      {req.reviewNote && (s === 'ChangesRequested' || s === 'Rejected') && <p className={`p-adv__alert${s === 'Rejected' ? ' is-bad' : ''}`} role="status"><b>আমাদের দলের বার্তা:</b> {req.reviewNote}</p>}

      <section className="p-adv__panel">
        <h2>জায়গা ও সময়</h2>
        <ul className="p-adv__basket">
          {req.lines.map((l) => (
            <li key={l.id}>
              <span className="p-adv__code">{l.productCode}</span>
              <span><b>{l.productName}</b><small>{dayLabel(l.startDate)} – {dayLabel(l.endDate)} · {unitText(l.units, l.unit)}</small></span>
              <span className={l.isQuote ? 'is-quote' : ''}>{l.isQuote ? 'কোটেশন' : money(l.net, req.currency)}</span>
            </li>
          ))}
        </ul>
        <div className="p-adv__thumbs">{req.lines.filter((l) => l.imageUrl).map((l) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={l.id} src={l.imageUrl!} alt={l.altText ?? l.productName} title={l.productCode} />)}</div>
        <dl className="p-adv__sum">
          <dt>উপমোট</dt><dd>{money(req.subtotal, req.currency)}</dd>
          <dt>দীর্ঘমেয়াদি ছাড়</dt><dd>− {money(req.discount, req.currency)}</dd>
          {req.needsQuote && <><dt>কোটেশনের জায়গা</dt><dd>{req.quoteAmount != null ? money(req.quoteAmount, req.currency) : 'দাম পরে জানানো হবে'}</dd></>}
          <dt>ভ্যাট ({toBn(req.vatPercent)}%)</dt><dd>{money(req.vat, req.currency)}</dd>
          <dt className="is-total">{final || (req.needsQuote && req.quoteAmount != null) ? 'মোট' : 'আনুমানিক মোট'}</dt><dd className="is-total">{money(req.total, req.currency)}</dd>
        </dl>
        <dl className="p-adv__facts p-adv__facts--wide">
          <dt>লিংক</dt><dd><a href={req.targetUrl} target="_blank" rel="noreferrer noopener nofollow">{req.targetUrl}</a></dd>
          <dt>লক্ষ্য পাঠক</dt><dd>{req.targets.map((t) => TARGET_SHORT[t] ?? t).join(', ')}</dd>
          {req.note && <><dt>আপনার নির্দেশনা</dt><dd>{req.note}</dd></>}
        </dl>
      </section>

      {s === 'Submitted' && <p className="p-adv__step">আপনার অনুরোধ আমাদের কাছে পর্যালোচনায় আছে। দুই কর্মদিবসের মধ্যে ইনভয়েস বা কোটেশন পাঠানো হবে।</p>}

      {s === 'Quoted' && (
        <section className="p-adv__panel p-adv__quote" data-quote>
          <h2>আমাদের কোটেশন</h2>
          <b className="p-adv__big">{money(req.quoteAmount, req.currency)}</b>
          <small>কোটেশনের জায়গাগুলোর দাম (ভ্যাট আলাদা)। সব মিলিয়ে মোট {money(req.total, req.currency)}{req.quoteValidUntil ? ` · মেয়াদ ${dayLabel(req.quoteValidUntil)} পর্যন্ত` : ''}</small>
          {req.quoteNote && <p>{req.quoteNote}</p>}
          <div className="p-adv__btns">
            <button type="button" className="c-btn" disabled={busy} onClick={() => act('accept', undefined, 'ইনভয়েস তৈরি হয়েছে। এবার পেমেন্ট করুন।')}>দাম মেনে নিলাম</button>
            <button type="button" className="c-btn c-btn--ghost" disabled={busy} onClick={() => act('cancel', undefined, 'অনুরোধ বাতিল হয়েছে।')}>না, বাতিল করুন</button>
          </div>
        </section>
      )}

      {s === 'Accepted' && (
        <form className="p-adv__panel c-catalog__form" onSubmit={(e) => { e.preventDefault(); void act('payment', pay, 'পেমেন্টের তথ্য পেয়েছি। যাচাই হলেই বিজ্ঞাপন চালু হবে।'); }}>
          <h2>পেমেন্ট করুন — {money(req.total, req.currency)}</h2>
          {req.invoiceNo && <p className="p-adv__hint">ইনভয়েস {req.invoiceNo}</p>}
          {card?.note && <p className="p-adv__pay-note">{card.note}</p>}
          <p>টাকা পাঠানোর পর মাধ্যম ও ট্রানজেকশন আইডি এখানে দিন।</p>
          <label>মাধ্যম<select className="c-select" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label>ট্রানজেকশন আইডি<input className="c-input" required minLength={4} maxLength={100} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></label>
          <div><button className="c-btn" disabled={busy}>পেমেন্ট জানান</button></div>
        </form>
      )}
      {s === 'PaymentSubmitted' && <p className="p-adv__step">আপনার পেমেন্ট যাচাই চলছে। সাধারণত একদিনের মধ্যে বিজ্ঞাপন চালু হয়ে যায়।</p>}

      {req.payments.length > 0 && (
        <section className="p-adv__panel"><h2>পেমেন্ট ও রসিদ</h2>
          <ul className="p-adv__basket">{req.payments.map((p) => (
            <li key={p.id}><span className="p-adv__code">রসিদ</span><span><b>{money(p.amount, p.currency)} · {METHODS.find(([k]) => k === p.method)?.[1] ?? p.method}</b><small>আইডি: {p.reference ?? '—'} · {p.receiptNo} · {PAY_STATUS[p.status] ?? p.status}{p.note ? ` · ${p.note}` : ''}</small></span><span /></li>
          ))}</ul>
        </section>
      )}

      {['Live', 'Finished'].includes(s) && (
        <div className="p-adv__stats"><div><span>দেখা হয়েছে</span><b>{toBn(req.impressions.toLocaleString('en-IN'))}</b></div><div><span>ক্লিক</span><b>{toBn(req.clicks.toLocaleString('en-IN'))}</b></div></div>
      )}

      {req.invoiceNo && (
        <section className="p-adv__invoice" data-invoice>
          <header><div><b>মুক্ত অক্ষর</b><small>বিজ্ঞাপন ইনভয়েস</small></div><div className="p-adv__invoice-no"><b>{req.invoiceNo}</b><small>{req.advertiserName}</small></div></header>
          <table>
            <thead><tr><th scope="col">জায়গা</th><th scope="col">সময়</th><th scope="col">টাকা</th></tr></thead>
            <tbody>{req.lines.map((l) => <tr key={l.id}><td>{l.productCode} · {l.productName}</td><td>{shortDay(l.startDate)} – {shortDay(l.endDate)} ({unitText(l.units, l.unit)})</td><td>{l.isQuote ? 'কোটেশন' : money(l.gross, req.currency)}</td></tr>)}</tbody>
          </table>
          <dl className="p-adv__sum">
            <dt>উপমোট</dt><dd>{money(req.subtotal + (req.quoteAmount ?? 0), req.currency)}</dd>
            <dt>ছাড়</dt><dd>− {money(req.discount, req.currency)}</dd>
            <dt>ভ্যাট ({toBn(req.vatPercent)}%)</dt><dd>{money(req.vat, req.currency)}</dd>
            <dt className="is-total">মোট</dt><dd className="is-total">{money(req.total, req.currency)}</dd>
          </dl>
          <button type="button" className="c-btn c-btn--ghost p-adv__noprint" onClick={() => window.print()}>ইনভয়েস প্রিন্ট করুন</button>
        </section>
      )}

      <div className="p-adv__btns">
        {(s === 'Draft' || s === 'ChangesRequested') && <button type="button" className="c-btn" onClick={() => onEdit(req)}>{s === 'Draft' ? 'সম্পাদনা করুন' : 'সম্পাদনা করে আবার পাঠান'}</button>}
        {CANCELLABLE.includes(s) && s !== 'Quoted' && <button type="button" className="c-btn c-btn--ghost" disabled={busy} onClick={() => act('cancel', undefined, 'অনুরোধ বাতিল হয়েছে।')}>অনুরোধ বাতিল করুন</button>}
      </div>
    </main>
  );
}
