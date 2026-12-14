'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuthModal } from './AuthModal';

async function post(path: string, body: Record<string, string>) {
  try {
    const res = await fetch(`/api/auth/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    return res.ok ? { ok: true as const, message: '' } : { ok: false as const, message: data.message ?? 'কিছু একটা সমস্যা হয়েছে।' };
  } catch {
    return { ok: false as const, message: 'সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না।' };
  }
}

/** The page the "forgot password" email links to: choose a new password. */
export function ResetPasswordForm({ token }: { token: string }) {
  const { open } = useAuthModal();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const a = String(f.get('password') ?? '');
    const b = String(f.get('again') ?? '');
    if (a.length < 8) return setError('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
    if (a !== b) return setError('দুটি পাসওয়ার্ড মেলেনি।');
    setBusy(true); setError(null);
    const r = await post('reset', { token, password: a });
    setBusy(false);
    if (r.ok) setDone(true); else setError(r.message);
  }

  if (!token) return <p className="c-auth__error" role="alert">লিংকটি সঠিক নয়। ইমেইলের লিংকটি পুরোটা খুলুন, অথবা আবার “পাসওয়ার্ড ভুলে গেছেন?” থেকে নতুন লিংক নিন।</p>;
  if (done) {
    return (
      <div className="p-account__done" role="status">
        <p className="c-auth__success">পাসওয়ার্ড বদলানো হয়েছে। নিরাপত্তার জন্য সব ডিভাইস থেকে আপনাকে বের করে দেওয়া হয়েছে — নতুন পাসওয়ার্ড দিয়ে ঢুকুন।</p>
        <button type="button" className="c-btn c-btn--lg" onClick={() => open('login')}>লগইন করুন</button>
      </div>
    );
  }
  return (
    <form className="p-account__form" onSubmit={submit} noValidate>
      <label className="c-field"><span className="c-field__label">নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)</span><input className="c-field__input" name="password" type="password" autoComplete="new-password" maxLength={128} /></label>
      <label className="c-field"><span className="c-field__label">আবার লিখুন</span><input className="c-field__input" name="again" type="password" autoComplete="new-password" maxLength={128} /></label>
      {error && <p className="c-auth__error" role="alert">{error} <button type="button" className="c-auth__forgot" onClick={() => open('forgot')}>নতুন লিংক নিন</button></p>}
      <button type="submit" className="c-btn c-btn--lg" disabled={busy}>{busy ? 'অপেক্ষা করুন…' : 'পাসওয়ার্ড বদলান'}</button>
    </form>
  );
}

/** The page the verification email links to: confirms the address as soon as it opens. */
export function VerifyEmail({ token }: { token: string }) {
  const [state, setState] = useState<'wait' | 'ok' | 'fail'>(token ? 'wait' : 'fail');
  const [message, setMessage] = useState(token ? '' : 'লিংকটি সঠিক নয়।');
  const once = useRef(false);

  useEffect(() => {
    if (!token || once.current) return;
    once.current = true; // React strict mode runs effects twice in development
    void post('verify', { token }).then((r) => { setState(r.ok ? 'ok' : 'fail'); setMessage(r.message); });
  }, [token]);

  return (
    <div className="p-account__done" role="status">
      {state === 'wait' && <p>যাচাই করা হচ্ছে…</p>}
      {state === 'ok' && <p className="c-auth__success">আপনার ইমেইল যাচাই হয়েছে। এখন পাসওয়ার্ড ভুলে গেলেও এই ইমেইলে লিংক পাবেন।</p>}
      {state === 'fail' && <p className="c-auth__error" role="alert">{message || 'যাচাই করা যায়নি।'}</p>}
      <Link href="/" className="c-btn c-btn--ghost">হোমে যান</Link>
    </div>
  );
}
