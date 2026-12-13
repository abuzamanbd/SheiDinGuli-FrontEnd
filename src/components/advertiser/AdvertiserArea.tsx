'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { BrandMark } from '../BrandMark';
import { toBn } from '@/lib/bn';
import { ADV_STATUS, type Account, type AdReq, type RateCard } from '@/lib/advertiser';
import { NewAdWizard } from './NewAdWizard';
import { RequestDetail, RequestList } from './RequestsView';

type Tab = 'new' | 'requests' | 'account';
type Msg = { text: string; err: boolean } | null;
const OPEN = ['Submitted', 'Quoted', 'Accepted', 'PaymentSubmitted', 'ChangesRequested'];

/** The advertiser's own area: business details, new ad requests, the list of requests with price, payment and results. */
export function AdvertiserArea({ displayName }: { displayName: string }) {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [reqs, setReqs] = useState<AdReq[]>([]);
  const [card, setCard] = useState<RateCard | null>(null);
  const [tab, setTab] = useState<Tab>('requests');
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdReq | null>(null);
  const [wizardKey, setWizardKey] = useState(0);
  const [msg, setMsg] = useState<Msg>(null);

  const load = useCallback(async () => {
    const [a, r, c] = await Promise.all([bff<Account>('GET', 'advertiser/account'), bff<AdReq[]>('GET', 'advertiser/requests'), bff<RateCard>('GET', 'public/ads/ratecard')]);
    setAccount(a.ok ? a.data : null);
    setReqs(r.data ?? []);
    setCard(c.data);
    if (a.ok && a.data && (r.data ?? []).length === 0) setTab('new');
  }, []);
  useEffect(() => { void load(); }, [load]);

  const upsert = (r: AdReq) => setReqs((l) => (l.some((x) => x.id === r.id) ? l.map((x) => (x.id === r.id ? r : x)) : [r, ...l]));
  const detail = openId ? reqs.find((r) => r.id === openId) : undefined;
  const go = (t: Tab) => { setMsg(null); setOpenId(null); setEditing(null); if (t === 'new') setWizardKey((k) => k + 1); setTab(t); };
  const openCount = reqs.filter((r) => OPEN.includes(r.status)).length;
  const tabs: [Tab, string, number][] = [['new', 'নতুন বিজ্ঞাপন', 0], ['requests', 'আমার অনুরোধ', openCount], ['account', 'ব্যবসার তথ্য', 0]];

  return (
    <div className="p-adv" data-section="advertiser.area">
      <header className="p-adv__bar">
        <Link href="/" className="p-adv__brand"><BrandMark className="p-adv__logo" height={38} /><span className="p-adv__brandname">মুক্ত <em>অক্ষর</em></span><span className="p-adv__tag">বিজ্ঞাপন</span></Link>
        {account && (
          <nav role="tablist" aria-label="বিজ্ঞাপনদাতা মেনু">
            {tabs.map(([id, label, n]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => go(id)}>{label}{n > 0 && <span>{toBn(n)}</span>}</button>)}
          </nav>
        )}
        <span className="p-adv__who"><span className="p-adv__avatar">{(account?.businessName ?? displayName).slice(0, 1)}</span><span><b>{account?.businessName ?? displayName}</b><small>বিজ্ঞাপনদাতা অ্যাকাউন্ট</small></span></span>
      </header>

      {msg && <div className="p-adv__main p-adv__main--wide"><p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role="status">{msg.text}</p></div>}
      {account === undefined && <main className="p-adv__main"><p>লোড হচ্ছে…</p></main>}
      {account === null && <main className="p-adv__main"><AccountForm onSaved={(a) => { setAccount(a); setTab('new'); setMsg({ text: 'ধন্যবাদ! আমরা আপনার তথ্য যাচাই করে জানাব। এর মধ্যেই অনুরোধ তৈরি করতে পারেন।', err: false }); }} /></main>}

      {account && <div className="p-adv__main p-adv__main--wide"><StatusBanner account={account} /></div>}

      {account && tab === 'account' && <main className="p-adv__main"><AccountForm account={account} onSaved={(a) => { setAccount(a); go('requests'); setMsg({ text: 'তথ্য সংরক্ষিত হয়েছে।', err: false }); }} /></main>}

      {account && tab === 'new' && !editing && (
        <NewAdWizard key={wizardKey} account={account} card={card} initial={null} onCancel={() => go('requests')}
          onDone={(r) => { upsert(r); setTab('requests'); setOpenId(r.id); setMsg({ text: r.status === 'Draft' ? 'খসড়া সংরক্ষিত হয়েছে।' : 'অনুরোধ জমা হয়েছে।', err: false }); }} />
      )}

      {account && tab === 'new' && editing && (
        <NewAdWizard key={editing.id} account={account} card={card} initial={editing} onCancel={() => go('requests')}
          onDone={(r) => { upsert(r); setEditing(null); setTab('requests'); setOpenId(r.id); setMsg({ text: r.status === 'Draft' ? 'খসড়া সংরক্ষিত হয়েছে।' : 'অনুরোধ জমা হয়েছে।', err: false }); }} />
      )}

      {account && tab === 'requests' && !detail && (
        <RequestList reqs={reqs} onNew={() => go('new')} onOpen={(r) => { setMsg(null); if (r.status === 'Draft' || r.status === 'ChangesRequested') { setEditing(r); setTab('new'); } else setOpenId(r.id); }} />
      )}
      {account && tab === 'requests' && detail && (
        <RequestDetail req={detail} card={card} onChange={upsert} onBack={() => { setOpenId(null); setMsg(null); }} onEdit={(r) => { setEditing(r); setTab('new'); }} />
      )}
    </div>
  );
}

function StatusBanner({ account }: { account: Account }) {
  if (account.status === 'Verified') return null;
  const text = account.status === 'Pending' ? 'আপনার ব্যবসার তথ্য যাচাই চলছে। এর মধ্যেই অনুরোধ জমা দিতে পারেন; ইনভয়েস যাচাই শেষ হওয়ার পর পাঠানো হবে।'
    : account.status === 'Rejected' ? 'আপনার তথ্য যাচাই করা যায়নি। “ব্যবসার তথ্য” ঠিক করে আবার জমা দিন।'
    : 'আপনার অ্যাকাউন্ট স্থগিত আছে। সহায়তা দলের সাথে যোগাযোগ করুন।';
  return <div className={`p-adv__banner is-${account.status.toLowerCase()}`} role="status"><b>{ADV_STATUS[account.status] ?? account.status}</b> — {text}{account.staffNote && <em> কারণ: {account.staffNote}</em>}</div>;
}

function AccountForm({ account, onSaved }: { account?: Account; onSaved: (a: Account) => void }) {
  const [f, setF] = useState({ businessName: account?.businessName ?? '', contactName: account?.contactName ?? '', phone: account?.phone ?? '', website: account?.website ?? '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    const r = await bff<Account>('PUT', 'advertiser/account', f);
    setBusy(false);
    if (r.ok && r.data) onSaved(r.data); else setErr(r.message);
  }
  return (
    <form className="c-catalog__form p-adv__panel" onSubmit={save}>
      <h2>{account ? 'ব্যবসার তথ্য' : 'বিজ্ঞাপনদাতার অ্যাকাউন্ট খুলুন'}</h2>
      {!account && <p>আপনার বর্তমান লগইনেই বিজ্ঞাপনদাতার অ্যাকাউন্ট যুক্ত হবে। আমরা তথ্য যাচাই করে ইনভয়েস পাঠাব।</p>}
      <label>ব্যবসা বা ব্র্যান্ডের নাম<input className="c-input" required maxLength={150} value={f.businessName} onChange={(e) => setF({ ...f, businessName: e.target.value })} /></label>
      <label>যোগাযোগের ব্যক্তির নাম<input className="c-input" required maxLength={100} value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></label>
      <label>ফোন নম্বর<input className="c-input" required inputMode="tel" maxLength={30} placeholder="+8801XXXXXXXXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
      <label>ওয়েবসাইট বা পেজের লিংক (ঐচ্ছিক)<input className="c-input" maxLength={300} placeholder="https://" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label>
      {err && <p className="c-field__error" role="alert">{err}</p>}
      <div><button className="c-btn" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : account ? 'সংরক্ষণ করুন' : 'অ্যাকাউন্ট খুলুন'}</button></div>
    </form>
  );
}
