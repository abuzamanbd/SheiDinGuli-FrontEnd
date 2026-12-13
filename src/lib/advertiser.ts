import { toBn } from './bn';

export type Unit = 'week' | 'issue' | 'month';
export type Group = 'home' | 'article' | 'other';

/** One thing that can be bought (H1, A2, N1 ...). `mode: 'quote'` means the price is agreed per request. */
export interface Product {
  code: string; name: string; group: Group; size: string; where: string; device: string; format: string; unit: Unit;
  mode: 'fixed' | 'quote'; price: number | null; active: boolean; soon: boolean; manual: boolean; bookedUntil: string | null;
}
export interface Tier { minUnits: number; percent: number }
export interface RateCard { currency: string; note: string | null; vatPercent: number; discounts: Tier[]; products: Product[] }

export interface Account { id: string; businessName: string; contactName: string; phone: string; website: string | null; status: string; staffNote: string | null; createdAtUtc: string; ownerName?: string | null }
export interface Payment { id: string; amount: number; currency: string; method: string; reference: string | null; status: string; receiptNo: string; note: string | null; createdAtUtc: string; confirmedAtUtc: string | null }
export interface Line {
  id: string; productCode: string; productName: string; group: string; size: string; unit: Unit; units: number; startDate: string; endDate: string;
  isQuote: boolean; unitPrice: number | null; gross: number; discount: number; net: number;
  imageMediaId: string | null; imageUrl: string | null; altText: string | null; manual: boolean; adId: string | null;
}
export interface Check { label: string; ok: boolean }
export interface AdReq {
  id: string; code: string; advertiserId: string; advertiserName: string; advertiserStatus: string; contactName: string; phone: string; title: string;
  startDate: string; endDate: string; targetUrl: string; targets: string[]; note: string | null; budget: string | null; quoteMonths: number; policyAccepted: boolean;
  status: string; currency: string; vatPercent: number; subtotal: number; discount: number; quoteAmount: number | null; needsQuote: boolean; vat: number; total: number;
  quoteNote: string | null; quoteValidUntil: string | null; reviewNote: string | null; staffNote: string | null; invoiceNo: string | null;
  createdAtUtc: string; submittedAtUtc: string | null; impressions: number; clicks: number;
  lines: Line[]; payments: Payment[]; checks: Check[];
}

export interface Summary { newRequests: number; missingImages: number; quoteWaiting: number; oldestQuoteDays: number; live: number; liveCapacity: number; monthRevenue: number; outstanding: number; currency: string }
export interface Booking { requestId: string; code: string; label: string; start: string; end: string; kind: 'live' | 'pay' | 'req' }
export interface Schedule { weeks: string[]; rows: { code: string; name: string; bookings: Booking[] }[] }

export type Tone = 'grey' | 'amber' | 'green' | 'red' | 'blue';
export const REQ_STATUS: Record<string, { label: string; tone: Tone }> = {
  Draft: { label: 'খসড়া', tone: 'grey' },
  Submitted: { label: 'পর্যালোচনায়', tone: 'amber' },
  Quoted: { label: 'কোটেশন পাঠানো হয়েছে', tone: 'blue' },
  Accepted: { label: 'পেমেন্ট বাকি', tone: 'red' },
  PaymentSubmitted: { label: 'পেমেন্ট যাচাই চলছে', tone: 'amber' },
  Paid: { label: 'পেমেন্ট হয়েছে', tone: 'green' },
  Live: { label: 'চলমান', tone: 'green' },
  Finished: { label: 'শেষ', tone: 'grey' },
  ChangesRequested: { label: 'পরিবর্তন দরকার', tone: 'red' },
  Rejected: { label: 'গ্রহণ করা হয়নি', tone: 'red' },
  Cancelled: { label: 'বাতিল', tone: 'grey' }
};
export const ADV_STATUS: Record<string, string> = { Pending: 'যাচাই চলছে', Verified: 'যাচাইকৃত', Rejected: 'যাচাই হয়নি', Suspended: 'স্থগিত' };
export const PAY_STATUS: Record<string, string> = { Pending: 'যাচাই চলছে', Confirmed: 'নিশ্চিত', Failed: 'পাওয়া যায়নি', Refunded: 'ফেরত' };
export const METHODS: [string, string][] = [['bkash', 'বিকাশ'], ['nagad', 'নগদ'], ['rocket', 'রকেট'], ['bank', 'ব্যাংক ট্রান্সফার'], ['upi', 'UPI (ভারত)'], ['other', 'অন্যান্য']];
export const UNIT_WORD: Record<Unit, string> = { week: 'সপ্তাহ', issue: 'সংখ্যা', month: 'মাস' };
export const TARGETS: [string, string][] = [['all', 'সব পাঠক'], ['story', 'গল্পের পাঠক'], ['poem', 'কবিতার পাঠক'], ['memory', 'স্মৃতিকথার পাঠক']];
export const TARGET_SHORT: Record<string, string> = { all: 'সব পাঠক', story: 'গল্প', poem: 'কবিতা', memory: 'স্মৃতিকথা' };
export const BUDGETS = ['৳২৫,০০০ – ৳৫০,০০০', '৳৫০,০০০ – ৳১,০০,০০০', '৳১,০০,০০০+', 'এখনো ঠিক হয়নি'];
export const DURATIONS = [1, 2, 4, 8];

export const money = (amount: number | null | undefined, currency = 'BDT') =>
  amount == null ? '—' : `${currency === 'INR' ? '₹' : '৳'}${toBn(Math.round(Number(amount)).toLocaleString(currency === 'INR' ? 'en-IN' : 'en-IN'))}`;

export const dayLabel = (iso: string) => new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
export const shortDay = (iso: string) => new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
export const unitText = (units: number, unit: Unit) => `${toBn(units)} ${UNIT_WORD[unit]}`;

export const discountPercent = (card: RateCard | null, units: number) =>
  Math.max(0, ...((card?.discounts ?? []).filter((d) => units >= d.minUnits).map((d) => d.percent)));

export interface BasketItem { code: string; units: number }

/** Same arithmetic as the server: fixed prices, long-run discount, then VAT on top. By-quotation places count as zero here. */
export function basketTotals(card: RateCard | null, items: BasketItem[]) {
  let sub = 0, disc = 0, quotes = 0;
  const lines = items.map((it) => {
    const p = card?.products.find((x) => x.code === it.code);
    if (!p || p.mode === 'quote' || !p.price) { quotes++; return { ...it, gross: 0, discount: 0, quote: true }; }
    const gross = p.price * it.units;
    const discount = Math.round((gross * discountPercent(card, it.units)) / 100);
    sub += gross; disc += discount;
    return { ...it, gross, discount, quote: false };
  });
  const vat = Math.round(((sub - disc) * (card?.vatPercent ?? 0)) / 100);
  return { lines, sub, disc, vat, total: sub - disc + vat, quotes };
}

export function priceLabel(p: Product, currency = 'BDT') {
  if (p.soon) return 'শীঘ্রই';
  if (p.mode === 'quote' || !p.price) return 'কোটেশন';
  return `${money(p.price, currency)}/${UNIT_WORD[p.unit]}`;
}

export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export const todayDhaka = () => isoDay(new Date(Date.now() + 6 * 3600 * 1000));
export const addDays = (iso: string, n: number) => isoDay(new Date(new Date(`${iso}T00:00:00Z`).getTime() + n * 86400000));
