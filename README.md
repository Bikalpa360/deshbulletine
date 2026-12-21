# দেশ বুলেটিন (Desh Bulletin) — সম্পূর্ণ নেটলিফাই ও গিট-ভিত্তিক সিএমএস গাইড

**সত্যের সন্ধানে, সংবাদের অঙ্গীকার**

দেশ বুলেটিন একটি আধুনিক, দ্রুতগতির ও সম্পূর্ণ বাংলা-সমর্থিত ডিজিটাল সংবাদ পোর্টাল। এই প্রজেক্টে রয়েছে:

- আধুনিক সংবাদপত্র-শৈলীর ফ্রন্টএন্ড (হালকা/ডার্ক মোড, রেসপনসিভ মোবাইল মেনু ও প্রিন্ট-ফ্রেন্ডলি লেআউট)
- গিট-ভিত্তিক কনটেন্ট ফাইল (`content/*.json`)
- নেটলিফাই + **Decap CMS** কনফিগারেশন (`public/admin/config.yml` ও `public/admin/index.html`)
- ফুল-স্ট্যাক Express অ্যাডমিন ড্যাশবোর্ড (`/admin`) — পাসওয়ার্ড হ্যাশিং (`scrypt`), টোকেন-ভিত্তিক অথেনটিকেশন ও ইমেজ আপলোড
- বিল্ড-টাইম স্ট্যাটিক SEO ও Facebook/WhatsApp/Messenger OpenGraph HTML জেনারেটর (`scripts/generate-static-seo.ts`)
- `sitemap.xml`, `robots.txt`, `rss.xml`, এবং `NewsArticle` + `BreadcrumbList` JSON-LD স্কিমা
- নিরাপদ অ্যাডস্টেরা (Adsterra) বিজ্ঞাপন স্লট ম্যানেজার

---

## ১. ফোল্ডার কাঠামো

```text
├── content/
│   ├── articles.json       # সকল সংবাদ (প্রকাশিত, খসড়া, শিডিউলড)
│   ├── categories.json     # বিভাগ ও উপবিভাগসমূহ
│   ├── navigation.json     # হেডার মেনু ও সাবমেনু
│   ├── breaking.json       # জরুরি সংবাদ টিকার ও গতি
│   ├── ads.json            # অ্যাডস্টেরা বিজ্ঞাপন প্লেসমেন্ট ও কোড
│   └── settings.json       # ওয়েবসাইটের নাম, লোগো, SEO, সোশ্যাল লিংক ও লেআউট
├── public/
│   ├── admin/
│   │   ├── index.html      # Decap CMS লোডার (Netlify Identity + Git Gateway)
│   │   └── config.yml      # Decap CMS সম্পূর্ণ কনফিগারেশন
│   ├── _redirects          # নেটলিফাই রিডাইরেক্ট ও SPA রুলস
│   └── favicon.svg
├── scripts/
│   └── generate-static-seo.ts # sitemap.xml, rss.xml, robots.txt ও OG HTML তৈরি করে
├── src/                    # React + Tailwind v4 ফ্রন্টএন্ড
├── server.ts               # Express ব্যাকএন্ড + অথেনটিকেটেড CMS API + ZIP এক্সপোর্ট
├── netlify.toml            # নেটলিফাই বিল্ড, রিডাইরেক্ট ও সিকিউরিটি হেডার
├── .env.example            # প্রয়োজনীয় এনভায়রনমেন্ট ভেরিয়েবল তালিকা
└── package.json
```

---

## ২. লোকাল চালানোর নিয়ম

```bash
npm install
npm run dev
```

ব্রাউজারে খুলুন: `http://localhost:3000`
অ্যাডমিন প্যানেল: `http://localhost:3000/admin`

প্রথমবার অ্যাডমিন প্যানেলে প্রবেশ করলে আপনি একটি নিরাপদ **প্রথমবার অ্যাডমিন সেটআপ** ফর্ম দেখতে পাবেন অথবা সার্ভারে `ADMIN_EMAIL` ও `ADMIN_PASSWORD` এনভায়রনমেন্ট ভেরিয়েবল সেট করে সরাসরি লগইন করতে পারবেন।

---

## ৩. GitHub ও Netlify-তে ডিপ্লয়মেন্ট (ধাপে ধাপে)

### ধাপ ক: GitHub রিপোজিটরিতে আপলোড
1. অ্যাডমিন প্যানেলের **ডিপ্লয়মেন্ট ও এক্সপোর্ট** ট্যাব থেকে সম্পূর্ণ ZIP ডাউনলোড করুন।
2. একটি নতুন GitHub রিপোজিটরি তৈরি করুন (যেমন: `desh-bulletin`) এবং ZIP-এর ফাইলগুলো `main` ব্রাঞ্চে পুশ করুন।

### ধাপ খ: Netlify-তে যুক্ত করা
1. [Netlify](https://app.netlify.com)-এ লগইন করে **Add new site → Import an existing project → GitHub** নির্বাচন করুন।
2. `desh-bulletin` রিপোজিটরিটি সিলেক্ট করুন।
3. `netlify.toml` ফাইল থাকায় নিচের সেটিংস স্বয়ংক্রিয়ভাবে যুক্ত হবে:
   - **Build command:** `npm run build:netlify`
   - **Publish directory:** `dist`
4. **Environment variables**-এ যোগ করুন:
   - `APP_URL` = আপনার আসল ডোমেইন (যেমন `https://your-domain.com`)
5. **Deploy site**-এ ক্লিক করুন।

### ধাপ গ: একবারের জন্য Decap CMS (Git-backed Admin) চালু করা
স্ট্যাটিক হোস্টিংয়ে নিরাপদ লগইন ও সরাসরি GitHub-এ ফাইল কমিট করার জন্য নিচের সেটিংসটি একবার সম্পন্ন করতে হয়:
1. Netlify ড্যাশবোর্ডে **Site configuration → Identity → Enable Identity** চালু করুন।
2. **Registration preferences** → **Invite only** সেট করুন (যাতে অপরিচিত কেউ অ্যাডমিন অ্যাকাউন্ট খুলতে না পারে)।
3. **Services → Git Gateway → Enable Git Gateway** চালু করুন।
4. **Identity → Invite users**-এ গিয়ে আপনার নিজের ইমেইলে আমন্ত্রণ পাঠান এবং ইমেইল থেকে পাসওয়ার্ড সেট করুন।
5. এখন `https://your-domain.com/admin/` ভিজিট করলে Decap CMS চালু হবে। কোনো সংবাদ প্রকাশ বা আপডেট করলে তা সরাসরি GitHub রিপোজিটরির `content/*.json` ফাইলে কমিট হবে এবং Netlify স্বয়ংক্রিয়ভাবে ওয়েবসাইটটি নতুন করে বিল্ড ও প্রকাশ করবে।

---

## ৪. Facebook ও সোশ্যাল মিডিয়া শেয়ারিং (OG Metadata)

প্রতিটি `npm run build:netlify` বিল্ডের সময় `scripts/generate-static-seo.ts` স্ক্রিপ্টটি স্বয়ংক্রিয়ভাবে প্রতিটি প্রকাশিত সংবাদের জন্য আলাদা স্ট্যাটিক HTML ফাইল তৈরি করে:
- `dist/news/<slug>/index.html`
- এতে `og:title`, `og:description`, `og:image`, `og:url`, `og:type="article"`, Twitter Card, Canonical URL এবং `NewsArticle` ও `BreadcrumbList` JSON-LD যুক্ত থাকে।

ফলে Facebook, WhatsApp ও Messenger-এ লিংক শেয়ার করলে সঠিক শিরোনাম, বিবরণ ও প্রধান ছবি দেখাবে।

---

## ৫. অ্যাডস্টেরা (Adsterra) বিজ্ঞাপন সেটআপ

অ্যাডমিন প্যানেলের **বিজ্ঞাপন (Adsterra)** ট্যাব অথবা `content/ads.json` থেকে:
- **Popunder**, **Social Bar** এবং ৭টি **Banner** পজিশন (নেভিগেশনের নিচে, হোমপেজ টপ, সেকশনের মাঝে, সাইডবার, সংবাদের ভেতরে, সংবাদের নিচে, ফুটার) আলাদাভাবে চালু বা বন্ধ করতে পারবেন।
- এই প্রজেক্টে কোনো হার্ডকোডেড পাবলিশার আইডি নেই; আপনার অনুমোদিত Adsterra ড্যাশবোর্ড থেকে প্রাপ্ত কোড শুধুমাত্র অ্যাডমিন প্যানেলে পেস্ট করুন।
- সাধারণ সংবাদের ভেতরে কখনো আনট্রাস্টেড স্ক্রিপ্ট রান করা হয় না।

---

## ৬. Google Search Console ও কাস্টম ডোমেইন

1. Netlify **Domain management** থেকে আপনার কাস্টম ডোমেইন যুক্ত করে DNS রেকর্ড আপডেট করুন ও SSL চালু করুন।
2. Google Search Console-এ প্রপার্টি যোগ করে সাইটম্যাপ জমা দিন:
   - `https://your-domain.com/sitemap.xml`
   - `https://your-domain.com/rss.xml`
