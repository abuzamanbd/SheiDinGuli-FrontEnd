'use client';

import { priceLabel, shortDay, type Group, type Product } from '@/lib/advertiser';

interface Props { products: Product[]; currency: string; page: Group; chosen: string[]; focus: string; onFocus: (code: string) => void }

/** The site drawn as a wireframe, with the places that can be bought as clickable boxes. */
export function AdSlotMap({ products, currency, page, chosen, focus, onFocus }: Props) {
  const by = (code: string) => products.find((p) => p.code === code);

  const slot = (code: string, className: string, label: string) => {
    const p = by(code);
    if (!p) return null;
    const off = p.soon || !p.active;
    const cls = ['p-adv__slot', className, chosen.includes(code) && 'is-chosen', focus === code && 'is-focus', off && 'is-off', !off && p.bookedUntil && 'is-booked'].filter(Boolean).join(' ');
    return (
      <button type="button" className={cls} aria-pressed={chosen.includes(code)} onClick={() => onFocus(code)} data-slot={code}>
        <span className="p-adv__code">{code}</span>
        <span className="p-adv__slot-text">{label}<small>{off ? (p.soon ? 'শীঘ্রই' : 'এখন বন্ধ') : p.bookedUntil ? `বুকড · ${shortDay(p.bookedUntil)} পর্যন্ত` : priceLabel(p, currency)}</small></span>
      </button>
    );
  };
  const Bar = ({ w }: { w: string }) => <span className="p-adv__bar-line" style={{ width: w }} />;
  const Block = ({ h }: { h: number }) => <div className="p-adv__block" style={{ height: h }} />;

  if (page === 'home') {
    return (
      <div className="p-adv__wire" data-page="home">
        <div className="p-adv__wire-head"><i /><Bar w="60px" /></div>
        {slot('H1', '', 'হেডার ব্যানার')}
        <div className="p-adv__wire-row">
          <div className="p-adv__block p-adv__block--hero" />
          <div className="p-adv__wire-col"><Block h={56} />{slot('H2', 'p-adv__slot--fill', 'সাইডবার বক্স')}</div>
        </div>
        <div className="p-adv__wire-grid4"><Block h={64} /><Block h={64} /><Block h={64} /><Block h={64} /></div>
        {slot('H3', '', 'সেকশনের মাঝে চওড়া ব্যানার')}
        <div className="p-adv__block p-adv__block--tint" style={{ height: 74 }} />
        <div className="p-adv__wire-grid2"><Block h={52} /><Block h={52} /></div>
        {slot('H4', '', 'ফুটারের ওপরে')}
        <div className="p-adv__wire-foot" />
      </div>
    );
  }

  if (page === 'article') {
    return (
      <div className="p-adv__wire" data-page="article">
        <div className="p-adv__wire-head"><i /><Bar w="60px" /></div>
        <div className="p-adv__wire-article">
          <div className="p-adv__wire-text">
            <Bar w="70%" /><Bar w="40%" /><Block h={110} /><Bar w="100%" /><Bar w="96%" /><Bar w="88%" />
            {slot('A1', '', 'লেখার ভেতরে')}
            <Bar w="100%" /><Bar w="92%" /><Bar w="97%" /><Bar w="60%" />
            {slot('A2', 'p-adv__slot--tall', 'লেখার শেষে স্পনসর্ড কার্ড')}
            <div className="p-adv__block p-adv__block--tint" style={{ height: 56 }} />
          </div>
          <div className="p-adv__wire-side">{slot('A3', 'p-adv__slot--side', 'পাশের স্টিকি বক্স')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-adv__other" data-page="other">
      {['C1', 'S1', 'N1', 'M1'].map((code) => {
        const p = by(code);
        if (!p) return null;
        const off = p.soon || !p.active;
        return (
          <button type="button" key={code} className={['p-adv__card', chosen.includes(code) && 'is-chosen', focus === code && 'is-focus', off && 'is-off'].filter(Boolean).join(' ')}
            aria-pressed={chosen.includes(code)} onClick={() => onFocus(code)} data-slot={code}>
            <span className="p-adv__code">{code}</span>
            <span className="p-adv__card-text"><b>{p.name}</b><small>{p.where}</small></span>
            <span className={`p-adv__card-price${p.mode === 'quote' && !off ? ' is-quote' : ''}`}>{off ? (p.soon ? 'শীঘ্রই আসছে' : 'এখন বন্ধ') : p.mode === 'quote' ? 'কোটেশন চান' : priceLabel(p, currency)}</span>
          </button>
        );
      })}
    </div>
  );
}
