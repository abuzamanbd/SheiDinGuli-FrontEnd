import type { HomeConfig } from '@/lib/types';

/** Every home block is listed here with a unique key. The admin turns blocks on/off and picks what they show. */
export const DEFAULT_HOME: HomeConfig = {
  layout: 'magazine',
  sections: [
    { key: 'home.ad.top', enabled: true },
    { key: 'home.hero.latest', enabled: true, title: 'সর্বশেষ', source: { mode: 'latest' }, count: 5 },
    { key: 'home.hero.slider', enabled: true, title: 'সম্পাদকের পছন্দ', source: { mode: 'manual', postIds: ['1', '2', '3'] }, count: 3 },
    { key: 'home.hero.top', enabled: true, title: 'শীর্ষ ৫', source: { mode: 'top', metric: 'views', period: 'week' }, count: 5, linkLabel: 'সব জনপ্রিয় লেখা', linkHref: '/top' },
    { key: 'home.categories', enabled: true, title: 'বিভাগ' },
    { key: 'home.stories', enabled: true, title: 'নির্বাচিত গল্প', subtitle: 'গল্প', source: { mode: 'postType', typeKey: 'story' }, count: 4, linkLabel: 'সব গল্প →', linkHref: '/category/golpo' },
    { key: 'home.poems', enabled: true, title: 'কবিতার পাতা', subtitle: 'কবিতা', source: { mode: 'postType', typeKey: 'poem' }, count: 3, linkLabel: 'সব কবিতা →', linkHref: '/category/kobita' },
    { key: 'home.memories', enabled: true, title: 'শৈশবের স্মৃতি', subtitle: 'স্মৃতিকথা', source: { mode: 'postType', typeKey: 'memory' }, count: 4, linkLabel: 'সব স্মৃতিকথা →', linkHref: '/category/smriti' },
    { key: 'home.sidebar.cta', enabled: true, title: 'প্রতিটি জীবনেই একটা গল্প আছে', body: 'আপনারটা লিখুন। প্রকাশের আগে আমাদের সম্পাদকেরা যত্ন নিয়ে পড়ে দেখবেন।', buttonLabel: 'লেখা শুরু করুন' },
    { key: 'home.sidebar.topics', enabled: true, title: 'বিষয়সমূহ' },
    { key: 'home.sidebar.ad', enabled: true },
    { key: 'home.authors', enabled: true, title: 'আমাদের লেখকেরা', count: 5, linkLabel: 'সব লেখক →', linkHref: '/author/tanjila_r' },
    { key: 'home.newsletter', enabled: true, title: 'সাপ্তাহিক বাছাই, আপনার ইনবক্সে', body: 'প্রতি শুক্রবার সপ্তাহের সেরা গল্প ও কবিতা।' }
  ]
};

