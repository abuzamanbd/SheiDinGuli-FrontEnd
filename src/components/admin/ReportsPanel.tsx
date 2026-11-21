'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { timeAgoBn } from '@/lib/bn';

interface Report { id: string; postId: string; postTitle: string; postSlug: string; postLive: boolean; reporterName: string | null; reason: number; details: string | null; status: number; createdAtUtc: string }
const REASON = ['কপিরাইট', 'আপত্তিকর', 'স্প্যাম', 'ব্যক্তিগত তথ্য', 'অন্য'];

/** Reader reports of posts. Resolve (action taken) or dismiss; hiding the post itself is done from "সব লেখা". */
export function ReportsPanel() {
  const [items, setItems] = useState<Report[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await bff<Report[]>('GET', 'admin/reports?status=0');
    if (r.ok) setItems(r.data ?? []); else { setItems([]); setError(r.message); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(id: string, status: 1 | 2) {
    const r = await bff('PUT', `admin/reports/${id}`, { status });
    if (r.ok) await load(); else setError(r.message);
  }

  return (
    <section className="c-held" data-section="admin.reports">
      <h2 className="c-held__title">পাঠকের অভিযোগ</h2>
      {error && <p className="c-comments__error" role="alert">{error}</p>}
      {items === null && <p>লোড হচ্ছে…</p>}
      {items?.length === 0 && <p className="c-comments__empty">কোনো খোলা অভিযোগ নেই।</p>}
      <ul className="c-held__list">
        {items?.map((x) => (
          <li key={x.id} className="c-held__item">
            <div><strong>{REASON[x.reason] ?? 'অন্য'}</strong> <small>{x.reporterName ?? 'অজানা'} · {timeAgoBn(x.createdAtUtc)}</small></div>
            {x.details && <p>{x.details}</p>}
            <small>লেখা: <Link href={`/post/${x.postSlug}`}>{x.postTitle}</Link>{x.postLive ? '' : ' (এখন প্রকাশিত নয়)'}</small>
            <div className="c-held__actions">
              <button type="button" className="c-btn" onClick={() => act(x.id, 1)}>ব্যবস্থা নেওয়া হয়েছে</button>
              <button type="button" className="c-btn c-btn--outline" onClick={() => act(x.id, 2)}>অগ্রাহ্য করুন</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
