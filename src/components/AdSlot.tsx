'use client';

import { useEffect, useRef, useState } from 'react';

const SHOW = process.env.NEXT_PUBLIC_SHOW_AD_PLACEHOLDERS === 'true';

type Shape = 'banner' | 'box' | 'tall' | 'inline';
const SIZES: Record<Shape, string> = { banner: '৭২৮ × ৯০', box: '৩০০ × ২৫০', tall: '৩০০ × ৬০০', inline: 'ইন-আর্টিকেল' };

/** The ids pages use for a place on the page -> the slot keys the admin panel assigns ads to. */
const SLOT_KEY: Record<string, string> = {
  'home.ad.top': 'home_top_banner', 'home.sidebar.ad': 'home_sidebar', 'home.mid': 'home_mid_banner', 'home.bottom': 'home_bottom_banner',
  'category.top': 'category_top_banner',
  'post.top': 'post_top_banner', 'post.inarticle': 'post_in_article', 'post.bottom': 'post_bottom', 'post.side': 'post_sidebar',
  'author.top': 'author_top_banner', 'author.side': 'author_sidebar', 'author.between': 'author_between_posts'
};

interface RunningAd { adId: string; slotKey: string; device: number; kind: number; imageUrl: string | null; altText: string | null; html: string | null; weight: number; categorySlug: string | null; sizeHint: string | null }

// One request per page load (and a fresh one after a minute), shared by every slot on the page.
const store: { at: number; p: Promise<RunningAd[]> | null } = { at: 0, p: null };
function loadAds(): Promise<RunningAd[]> {
  if (!store.p || Date.now() - store.at > 60_000) {
    store.at = Date.now();
    store.p = fetch('/api/bff/public/ads', { cache: 'no-store' }).then((r) => (r.ok ? (r.json() as Promise<RunningAd[]>) : [])).catch(() => []);
  }
  return store.p;
}

function pickWeighted(list: RunningAd[]): RunningAd | null {
  if (list.length === 0) return null;
  const total = list.reduce((n, a) => n + Math.max(1, a.weight), 0);
  let r = Math.random() * total;
  for (const a of list) { r -= Math.max(1, a.weight); if (r <= 0) return a; }
  return list[0];
}

/** A place for an advertisement. Shows an ad the admin assigned to this slot, otherwise nothing (or a dashed placeholder while designing). */
export function AdSlot({ slot, shape = 'banner', category }: { slot: string; shape?: Shape; category?: string }) {
  const key = SLOT_KEY[slot] ?? slot;
  const [ad, setAd] = useState<RunningAd | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const counted = useRef(false);

  useEffect(() => {
    let live = true;
    void loadAds().then((all) => {
      if (!live) return;
      const mine = all.filter((a) => a.slotKey === key && (!a.categorySlug || a.categorySlug === category));
      setAd(pickWeighted(mine));
    });
    return () => { live = false; };
  }, [key, category]);

  // Count an impression once, when at least half of the ad is on screen.
  useEffect(() => {
    if (!ad || !box.current || counted.current) return;
    const el = box.current;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !counted.current) {
        counted.current = true;
        void fetch(`/api/bff/public/ads/${ad.adId}/impression?slot=${encodeURIComponent(key)}`, { method: 'POST', keepalive: true }).catch(() => undefined);
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [ad, key]);

  const device = ad?.device === 1 ? ' c-ad--desktop' : ad?.device === 2 ? ' c-ad--mobile' : '';

  if (ad) {
    const h = Number(/x(\d+)/.exec(ad.sizeHint ?? '')?.[1]) || 250;
    return (
      <div ref={box} className={`c-ad c-ad--live c-ad--${shape}${device}`} data-ad-slot={slot} role="complementary" aria-label="বিজ্ঞাপন">
        {ad.kind === 0 && ad.imageUrl ? (
          <a href={`/api/ad/${ad.adId}?slot=${encodeURIComponent(key)}`} target="_blank" rel="sponsored noopener nofollow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ad.imageUrl} alt={ad.altText ?? 'বিজ্ঞাপন'} loading="lazy" />
          </a>
        ) : ad.html ? (
          <iframe title="বিজ্ঞাপন" srcDoc={ad.html} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" loading="lazy" style={{ width: '100%', height: h, border: 0 }} />
        ) : null}
        <span className="c-ad__tag">বিজ্ঞাপন</span>
      </div>
    );
  }

  if (!SHOW) return <div data-ad-slot={slot} />;
  return (
    <div className={`c-ad c-ad--${shape}`} data-ad-slot={slot} role="complementary" aria-label="বিজ্ঞাপন">
      <span className="c-ad__label">বিজ্ঞাপন</span>
      <span className="c-ad__size">{SIZES[shape]} · {slot}</span>
    </div>
  );
}
