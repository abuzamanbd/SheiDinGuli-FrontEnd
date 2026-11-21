'use client';

import { useState } from 'react';
import { bff } from '@/lib/bff';
import { Icon } from '../Icon';
import { isRealId } from '@/lib/social';
import { useAuthModal } from '../auth/AuthModal';

const REASONS: [number, string][] = [[0, 'কপিরাইট / অন্যের লেখা'], [1, 'আপত্তিকর বা অশালীন'], [2, 'স্প্যাম বা বিজ্ঞাপন'], [3, 'ব্যক্তিগত তথ্য প্রকাশ'], [4, 'অন্য কারণ']];

/** "Report this post": opens a small form; signed-in readers only (stops drive-by spam). */
export function ReportButton({ postId }: { postId: string }) {
  const { user, open } = useAuthModal();
  const [show, setShow] = useState(false);
  const [reason, setReason] = useState(1);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);
  if (!isRealId(postId)) return null;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const r = await bff('POST', `reports/posts/${postId}`, { reason, details: details || null });
    setBusy(false);
    if (r.ok) { setMsg({ text: 'ধন্যবাদ, আমরা বিষয়টি দেখব।', err: false }); setShow(false); setDetails(''); }
    else setMsg({ text: r.message ?? 'জানানো যায়নি।', err: true });
  }

  return (
    <div className="c-report">
      <button type="button" className="p-article__report" onClick={() => { if (!user) open('login'); else setShow((v) => !v); }}><Icon name="flag" />অনুপযুক্ত মনে হলে জানান</button>
      {show && (
        <form className="c-report__form" onSubmit={send}>
          <label>কারণ<select value={reason} onChange={(e) => setReason(Number(e.target.value))}>{REASONS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          <label>আরও কিছু বলবেন? (ঐচ্ছিক)<textarea rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} /></label>
          <div><button type="submit" className="c-btn" disabled={busy}>{busy ? 'পাঠানো হচ্ছে…' : 'জানান'}</button> <button type="button" className="c-btn c-btn--ghost" onClick={() => setShow(false)}>বাতিল</button></div>
        </form>
      )}
      {msg && <p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role="status">{msg.text}</p>}
    </div>
  );
}
