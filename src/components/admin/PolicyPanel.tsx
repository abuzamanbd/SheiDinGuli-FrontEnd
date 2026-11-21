'use client';

import { useCallback, useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { toBn } from '@/lib/bn';

interface List { id: string; name: string; category: number; severity: number; appliesTo: number; description: string | null; isActive: boolean; termCount: number }
interface Term { id: string; term: string; matchType: number }
interface Detail { list: List; terms: Term[] }

const CATEGORY = ['গালিগালাজ', 'বিদ্বেষ', 'যৌন', 'ধর্ম-সংবেদনশীল', 'রাজনীতি-সংবেদনশীল', 'স্প্যাম', 'ব্যক্তিগত তথ্য', 'অন্যান্য'];
const SEVERITY = ['সতর্কতা', 'চিহ্নিত করে পর্যালোচনায়', 'আটকে দেয়'];
const MATCH = ['পুরো শব্দ', 'শব্দের শুরু', 'যেকোনো অংশ'];
const ALL_FIELDS = 31;

/** Word lists the scanner uses: which words, how strict (warn / flag for review / block), and where they apply. */
export function PolicyPanel() {
  const [lists, setLists] = useState<List[] | null>(null);
  const [sel, setSel] = useState<Detail | null>(null);
  const [form, setForm] = useState<{ id: string | null; name: string; category: number; severity: number; description: string } | null>(null);
  const [words, setWords] = useState('');
  const [match, setMatch] = useState(0);
  const [msg, setMsg] = useState<{ text: string; err: boolean } | null>(null);

  const loadLists = useCallback(async () => {
    const r = await bff<List[]>('GET', 'admin/policy/lists');
    if (r.ok) setLists(r.data ?? []); else { setLists([]); setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true }); }
  }, []);
  const open = useCallback(async (id: string) => {
    const r = await bff<Detail>('GET', `admin/policy/lists/${id}`);
    if (r.ok && r.data) setSel(r.data); else setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true });
  }, []);
  useEffect(() => { void loadLists(); }, [loadLists]);

  async function saveList(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const body = { name: form.name, category: form.category, severity: form.severity, appliesTo: ALL_FIELDS, description: form.description || null };
    const r = form.id ? await bff('PUT', `admin/policy/lists/${form.id}`, body) : await bff('POST', 'admin/policy/lists', body);
    if (!r.ok) { setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true }); return; }
    setForm(null); setMsg({ text: 'সংরক্ষণ হয়েছে।', err: false }); await loadLists(); if (sel) await open(sel.list.id);
  }

  async function toggle(l: List) {
    const r = await bff('PUT', `admin/policy/lists/${l.id}/active`, { active: !l.isActive });
    if (r.ok) { await loadLists(); if (sel?.list.id === l.id) await open(l.id); } else setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true });
  }

  async function addWords(e: React.FormEvent) {
    e.preventDefault();
    if (!sel) return;
    const terms = words.split(/\r?\n|,/).map((w) => w.trim()).filter(Boolean);
    if (terms.length === 0) return;
    const r = await bff<{ added: number }>('POST', `admin/policy/lists/${sel.list.id}/terms`, { terms, matchType: match });
    if (!r.ok) { setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true }); return; }
    setWords(''); setMsg({ text: `${toBn(r.data?.added ?? 0)}টি নতুন শব্দ যোগ হয়েছে।`, err: false }); await open(sel.list.id); await loadLists();
  }

  async function del(t: Term) {
    if (!sel) return;
    const r = await bff('DELETE', `admin/policy/lists/${sel.list.id}/terms/${t.id}`);
    if (r.ok) { await open(sel.list.id); await loadLists(); } else setMsg({ text: r.message ?? 'কিছু একটা ভুল হয়েছে।', err: true });
  }

  return (
    <section className="c-catalog" data-section="admin.policy">
      <div className="c-catalog__head"><h2>নীতিমালা শব্দ তালিকা</h2><button type="button" className="c-btn" onClick={() => setForm({ id: null, name: '', category: 0, severity: 1, description: '' })}>+ নতুন তালিকা</button></div>
      {msg && <p className={`c-catalog__msg${msg.err ? ' is-err' : ''}`} role={msg.err ? 'alert' : 'status'}>{msg.text}</p>}

      {form && (
        <form className="c-catalog__form" onSubmit={saveList}>
          <div className="c-catalog__cols">
            <label>তালিকার নাম<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} /></label>
            <label>ধরন<select value={form.category} onChange={(e) => setForm({ ...form, category: Number(e.target.value) })}>{CATEGORY.map((c, i) => <option key={c} value={i}>{c}</option>)}</select></label>
            <label>কড়াকড়ি<select value={form.severity} onChange={(e) => setForm({ ...form, severity: Number(e.target.value) })}>{SEVERITY.map((c, i) => <option key={c} value={i}>{c}</option>)}</select></label>
          </div>
          <label>বর্ণনা (ঐচ্ছিক)<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} /></label>
          <div className="c-catalog__btns"><button type="submit" className="c-btn">সংরক্ষণ</button><button type="button" className="c-btn c-btn--ghost" onClick={() => setForm(null)}>বাতিল</button></div>
        </form>
      )}

      {lists === null && <p>লোড হচ্ছে…</p>}
      {lists?.length === 0 && <p className="c-comments__empty">এখনো কোনো তালিকা নেই।</p>}
      <ul className="c-catalog__list">
        {lists?.map((l) => (
          <li key={l.id} className={`c-catalog__row${l.isActive ? '' : ' is-off'}${sel?.list.id === l.id ? ' is-sel' : ''}`}>
            <div className="c-catalog__name"><b>{l.name}</b><small>{CATEGORY[l.category]} · {SEVERITY[l.severity]} · {toBn(l.termCount)}টি শব্দ{l.isActive ? '' : ' · বন্ধ'}</small></div>
            <div className="c-catalog__btns">
              <button type="button" className="c-btn c-btn--ghost" onClick={() => open(l.id)}>শব্দ দেখুন</button>
              <button type="button" className="c-btn c-btn--ghost" onClick={() => setForm({ id: l.id, name: l.name, category: l.category, severity: l.severity, description: l.description ?? '' })}>সম্পাদনা</button>
              <button type="button" className="c-btn c-btn--ghost" onClick={() => toggle(l)}>{l.isActive ? 'বন্ধ করুন' : 'চালু করুন'}</button>
            </div>
          </li>
        ))}
      </ul>

      {sel && (
        <div className="c-catalog__form" style={{ marginTop: 16 }}>
          <strong>“{sel.list.name}” — শব্দসমূহ</strong>
          <form onSubmit={addWords} style={{ display: 'grid', gap: 8 }}>
            <label>নতুন শব্দ (প্রতি লাইনে একটি, বা কমা দিয়ে)<textarea rows={3} value={words} onChange={(e) => setWords(e.target.value)} /></label>
            <div className="c-catalog__btns">
              <select value={match} onChange={(e) => setMatch(Number(e.target.value))} aria-label="মিল খোঁজার ধরন">{MATCH.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
              <button type="submit" className="c-btn" disabled={!words.trim()}>যোগ করুন</button>
            </div>
          </form>
          <ul className="c-catalog__terms">{sel.terms.map((t) => <li key={t.id}>{t.term}<button type="button" aria-label={`${t.term} মুছুন`} onClick={() => del(t)}>×</button></li>)}</ul>
          {sel.terms.length === 0 && <small>এই তালিকায় এখনো কোনো শব্দ নেই।</small>}
        </div>
      )}
    </section>
  );
}
