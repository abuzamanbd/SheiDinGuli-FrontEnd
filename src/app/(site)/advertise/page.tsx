import Link from 'next/link';
import { getRateCardFromApi } from '@/lib/api/http';
import { UNIT_WORD, money } from '@/lib/advertiser';
import { toBn } from '@/lib/bn';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({ title: 'বিজ্ঞাপন দিন — মুক্ত অক্ষর', description: 'আপনার পণ্য বা ব্যবসার বিজ্ঞাপন বাংলা পাঠকদের সামনে তুলে ধরুন। জায়গা বেছে নিন, দাম জানুন, অনলাইনেই অনুরোধ করুন।', path: '/advertise' });

const STEPS: [string, string][] = [
  ['অ্যাকাউন্ট খুলুন', 'ব্যবসার নাম ও যোগাযোগের তথ্য দিন। আমরা যাচাই করে জানাব।'],
  ['অনুরোধ পাঠান', 'কোথায়, কোন তারিখে ও কী বিজ্ঞাপন দেখাতে চান তা লিখুন এবং ছবি দিন।'],
  ['দাম ঠিক করুন', 'নির্ধারিত দাম থাকলে সাথে সাথে হিসাব দেখুন; নইলে আমরা কোটেশন পাঠাব।'],
  ['পেমেন্ট করুন', 'দাম মেনে নিয়ে পেমেন্ট জানান। নিশ্চিত হলেই বিজ্ঞাপন চালু হবে।']
];

/** Public page for advertisers: how it works and what each place costs. */
export default async function AdvertisePage() {
  const card = await getRateCardFromApi();
  return (
    <div className="p-advertise" data-section="advertise.page">
      <div className="l-wrap l-wrap--read">
        <span className="c-badge c-badge--solid">বিজ্ঞাপন</span>
        <h1 className="p-advertise__title">আপনার পণ্য পৌঁছে দিন বাংলা পাঠকদের কাছে</h1>
        <p className="p-advertise__lead">গল্প, কবিতা আর স্মৃতির এই পাঠকদের সামনে আপনার ব্যবসার বিজ্ঞাপন দেখান। কোথায় দেখানো হবে তা আপনি বেছে নেন, ফলাফল (কতজন দেখল, কতজন ক্লিক করল) নিজের অ্যাকাউন্টেই দেখেন।</p>
        <Link href="/advertiser" className="c-btn">বিজ্ঞাপনের অনুরোধ করুন</Link>

        <h2 className="p-advertise__h">কীভাবে কাজ করে</h2>
        <ol className="p-advertise__steps">
          {STEPS.map(([t, d], i) => <li key={t}><span>{i + 1}</span><div><b>{t}</b><p>{d}</p></div></li>)}
        </ol>

        <h2 className="p-advertise__h">কোথায় বিজ্ঞাপন দেওয়া যায়</h2>
        {!card?.products || card.products.filter((p) => p.active).length === 0 ? <p>জায়গার তালিকা শীঘ্রই আসছে।</p> : (
          <div className="p-advertise__table" role="table" aria-label="বিজ্ঞাপনের জায়গা ও দাম">
            {card.products.filter((p) => p.active).map((p) => (
              <div className="p-advertise__row" role="row" key={p.code}>
                <div><span className="p-adv__code">{p.code}</span><div><b>{p.name}</b><small>{p.where} · {p.size}</small></div></div>
                <div className="p-advertise__price">{p.mode === 'fixed' && p.price ? <><b>{money(p.price, card.currency)}</b><small>প্রতি {UNIT_WORD[p.unit]}</small></> : <small>কোটেশনের মাধ্যমে</small>}</div>
              </div>
            ))}
          </div>
        )}
        {card?.discounts && card.discounts.length > 0 && (
          <ul className="p-advertise__disc" aria-label="দীর্ঘমেয়াদি ছাড়">
            {card.discounts.map((d) => <li key={d.minUnits}>{toBn(d.minUnits)}+ সপ্তাহে {toBn(d.percent)}% ছাড়</li>)}
            <li>দামের ওপর {toBn(card.vatPercent)}% ভ্যাট যুক্ত হবে</li>
          </ul>
        )}
        {card?.note && <p className="p-advertise__note">{card.note}</p>}
        <p className="p-advertise__note">বিজ্ঞাপন প্রকাশের আগে আমাদের সম্পাদনা দল ছবি ও লিংক দেখে নেয়। বিভ্রান্তিকর বা আইনবিরুদ্ধ বিজ্ঞাপন নেওয়া হয় না।</p>
      </div>
    </div>
  );
}
