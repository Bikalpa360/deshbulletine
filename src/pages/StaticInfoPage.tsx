import { useState, type FormEvent } from 'react';
import type { SiteSettings } from '../types/cms.ts';
import { sendContactMessage } from '../lib/api.ts';

export type StaticPageKey =
  | 'about'
  | 'contact'
  | 'privacy-policy'
  | 'terms'
  | 'disclaimer'
  | 'editorial-policy'
  | 'advertisement-policy'
  | 'not-found';

interface StaticInfoPageProps {
  page: StaticPageKey;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function StaticInfoPage({ page, settings, onNavigate }: StaticInfoPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await sendContactMessage({ name, email, subject, message });
      setStatus({ type: 'ok', text: res.message });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'বার্তা পাঠানো যায়নি। অনুগ্রহ করে পরে চেষ্টা করুন।',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (page === 'not-found') {
    return (
      <main className="max-w-[760px] mx-auto px-4 md:px-6 py-24 text-center">
        <div className="font-serif text-6xl font-bold text-slate-300 dark:text-slate-700 tabular-nums">
          ৪০৪
        </div>
        <h1 className="mt-4 font-serif text-3xl font-bold text-slate-950 dark:text-white">
          পৃষ্ঠাটি খুঁজে পাওয়া যায়নি
        </h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          আপনি যে ঠিকানাটি খুঁজছেন তা পরিবর্তন করা হয়েছে অথবা বর্তমানে উপলব্ধ নেই।
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mt-7 px-6 py-2.5 text-sm font-medium bg-slate-950 dark:bg-red-700 text-white hover:bg-red-700 rounded-sm cursor-pointer"
        >
          প্রচ্ছদে ফিরে যান
        </button>
      </main>
    );
  }

  const pageMap: Record<Exclude<StaticPageKey, 'not-found' | 'contact'>, { title: string; body: string[] }> = {
    about: {
      title: 'আমাদের সম্পর্কে',
      body: [
        `${settings.siteName} (${settings.englishName}) বাংলাদেশের একটি আধুনিক, নিরপেক্ষ ও নির্ভরযোগ্য ডিজিটাল সংবাদ পোর্টাল। আমাদের মূল অঙ্গীকার—"${settings.tagline}"।`,
        'জাতীয়, রাজনীতি, আন্তর্জাতিক, অর্থনীতি, খেলাধুলা, বিনোদন, প্রযুক্তি, স্বাস্থ্য ও শিক্ষা—প্রতিটি বিভাগে আমরা যাচাইকৃত তথ্য ও দায়িত্বশীল সাংবাদিকতায় বিশ্বাসী।',
        `সম্পাদক: ${settings.editorName}। প্রকাশক: ${settings.publisherName}। কার্যালয়: ${settings.address}।`,
      ],
    },
    'privacy-policy': {
      title: 'গোপনীয়তা নীতি (Privacy Policy)',
      body: [
        `${settings.siteName} পাঠকের ব্যক্তিগত তথ্যের গোপনীয়তা রক্ষায় প্রতিশ্রুতিবদ্ধ। সাধারণভাবে সংবাদ পড়ার জন্য কোনো ব্যক্তিগত তথ্য দেওয়ার প্রয়োজন হয় না।`,
        'যোগাযোগ ফর্মের মাধ্যমে পাঠানো নাম, ইমেইল ও বার্তা শুধুমাত্র পাঠকের প্রশ্নের উত্তর দিতে ব্যবহৃত হয়। কোনো তথ্য তৃতীয় পক্ষের কাছে বিক্রি করা হয় না।',
        'আমাদের ওয়েবসাইটে তৃতীয় পক্ষের বিজ্ঞাপন নেটওয়ার্ক (যেমন Adsterra) চালু করা হলে সংশ্লিষ্ট নেটওয়ার্কের নিজস্ব কুকি ও গোপনীয়তা নীতি প্রযোজ্য হতে পারে।',
      ],
    },
    terms: {
      title: 'ব্যবহারের শর্তাবলি (Terms & Conditions)',
      body: [
        `${settings.siteName}-এ প্রকাশিত সকল সংবাদ, ছবি, শিরোনাম ও লেখা কপিরাইট আইনের অধীনে সংরক্ষিত। অনুমতি ব্যতীত বাণিজ্যিক উদ্দেশ্যে পুনঃপ্রকাশ নিষিদ্ধ।`,
        'পাঠকেরা সামাজিক মাধ্যমে আমাদের সংবাদের সরাসরি লিংক শেয়ার করতে পারবেন। উদ্ধৃতি ব্যবহারের ক্ষেত্রে মূল সূত্র ও লিংক উল্লেখ করা বাধ্যতামূলক।',
      ],
    },
    disclaimer: {
      title: 'দাবিত্যাগ (Disclaimer)',
      body: [
        'প্রকাশিত প্রতিটি প্রতিবেদন যথাসাধ্য যাচাই-বাছাই করে প্রকাশ করা হয়। তবুও কোনো অনিচ্ছাকৃত তথ্যগত ত্রুটি নজরে এলে আমাদের সম্পাদকীয় ইমেইলে জানানোর অনুরোধ করা হচ্ছে।',
        'মতামত কলাম বা সাক্ষাৎকারে প্রকাশিত বক্তব্য সংশ্লিষ্ট লেখক বা ব্যক্তির একান্ত নিজস্ব; তা সবসময় প্রতিষ্ঠানের সম্পাদকীয় অবস্থান নির্দেশ করে না।',
      ],
    },
    'editorial-policy': {
      title: 'সম্পাদকীয় নীতিমালা',
      body: [
        'আমরা তথ্যের সত্যতা, ন্যায্যতা, নিরপেক্ষতা ও জনস্বার্থকে সর্বোচ্চ অগ্রাধিকার দিই। একতরফা অভিযোগ বা যাচাইবিহীন গুজব প্রকাশ করা থেকে বিরত থাকি।',
        'কোনো সংবাদের তথ্যগত সংশোধন প্রয়োজন হলে আমরা স্বচ্ছভাবে হালনাগাদের সময় ও সংশোধনী উল্লেখ করে দিই।',
      ],
    },
    'advertisement-policy': {
      title: 'বিজ্ঞাপন নীতিমালা',
      body: [
        'দেশ বুলেটিনে সম্পাদকীয় কনটেন্ট ও বিজ্ঞাপন স্পষ্টভাবে পৃথক রাখা হয়। বিজ্ঞাপনদাতা বা বিজ্ঞাপন নেটওয়ার্ক আমাদের সংবাদ পরিবেশনার স্বাধীনতাকে প্রভাবিত করে না।',
        'বেআইনি, প্রতারণামূলক বা ক্ষতিকর পণ্যের বিজ্ঞাপন গ্রহণ করা হয় না। বিজ্ঞাপন সংক্রান্ত যোগাযোগের জন্য আমাদের ইমেইলে বার্তা পাঠান।',
      ],
    },
  };

  if (page === 'contact') {
    return (
      <main className="max-w-[960px] mx-auto px-4 md:px-6 py-12">
        <header className="pb-5 mb-8 border-b-2 border-slate-950 dark:border-slate-200">
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-slate-950 dark:text-white">
            যোগাযোগ করুন
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            সংবাদ, মতামত, সংশোধনী বা বিজ্ঞাপন সংক্রান্ত যেকোনো প্রয়োজনে আমাদের সাথে যোগাযোগ করুন।
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4 text-sm text-slate-700 dark:text-slate-300">
            <div>
              <h2 className="font-semibold text-slate-950 dark:text-white mb-1">প্রধান কার্যালয়</h2>
              <p>{settings.address}</p>
            </div>
            <div>
              <h2 className="font-semibold text-slate-950 dark:text-white mb-1">ফোন</h2>
              <p className="tabular-nums">{settings.phone}</p>
            </div>
            <div>
              <h2 className="font-semibold text-slate-950 dark:text-white mb-1">ইমেইল</h2>
              <p>{settings.email}</p>
            </div>
            <div>
              <h2 className="font-semibold text-slate-950 dark:text-white mb-1">সম্পাদকীয়</h2>
              <p>{settings.editorName}</p>
            </div>
          </div>

          <form onSubmit={handleContactSubmit} className="md:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-sm">
                <span className="text-slate-700 dark:text-slate-300 font-medium">আপনার নাম</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-sm focus:outline-none focus:border-red-700"
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-700 dark:text-slate-300 font-medium">ইমেইল</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-sm focus:outline-none focus:border-red-700"
                />
              </label>
            </div>
            <label className="block text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium">বিষয়</span>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-sm focus:outline-none focus:border-red-700"
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium">বার্তা</span>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-sm focus:outline-none focus:border-red-700"
              />
            </label>

            {status && (
              <p
                className={`text-sm px-3 py-2 rounded-sm ${
                  status.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300'
                }`}
              >
                {status.text}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-sm font-medium bg-red-700 hover:bg-red-800 text-white rounded-sm disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'পাঠানো হচ্ছে...' : 'বার্তা পাঠান'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const content = pageMap[page];

  return (
    <main className="max-w-[820px] mx-auto px-4 md:px-6 py-12">
      <header className="pb-5 mb-8 border-b-2 border-slate-950 dark:border-slate-200">
        <h1 className="font-serif text-3xl md:text-4xl font-bold text-slate-950 dark:text-white">
          {content.title}
        </h1>
      </header>
      <div className="space-y-5 font-serif text-[17px] leading-[1.85] text-slate-800 dark:text-slate-200">
        {content.body.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
    </main>
  );
}
