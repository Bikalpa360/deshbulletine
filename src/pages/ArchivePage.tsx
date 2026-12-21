import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import type { PortalData } from '../types/cms.ts';
import { formatRelativeBengaliTime, toBengaliNumber } from '../lib/bengali.ts';
import { applyCategorySeo } from '../lib/seo.ts';
import { PortalImage } from '../components/PortalImage.tsx';

interface ArchivePageProps {
  mode: 'category' | 'author' | 'search';
  value: string;
  data: PortalData;
  onNavigate: (path: string) => void;
}

export function ArchivePage({ mode, value, data, onNavigate }: ArchivePageProps) {
  const { articles, categories, settings } = data;
  const [queryInput, setQueryInput] = useState(mode === 'search' ? value : '');
  const [selectedCatFilter, setSelectedCatFilter] = useState('all');

  const category = mode === 'category' ? categories.find((c) => c.slug === value) : undefined;
  const subCategories = category ? categories.filter((c) => c.parentSlug === category.slug) : [];

  useEffect(() => {
    if (mode === 'category' && category) {
      applyCategorySeo(category, settings);
    } else if (mode === 'search') {
      document.title = `অনুসন্ধান: ${value} | ${settings.siteName}`;
      setQueryInput(value);
    } else if (mode === 'author') {
      document.title = `${value} – প্রতিবেদক | ${settings.siteName}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [mode, value]);

  const getCategoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name || slug;

  const filtered = articles.filter((a) => {
    if (mode === 'category') {
      return (
        a.categorySlug === value ||
        a.subcategorySlug === value ||
        subCategories.some((sub) => sub.slug === a.subcategorySlug)
      );
    }
    if (mode === 'author') {
      return a.reporter.toLowerCase() === value.toLowerCase();
    }
    const q = value.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.excerpt.toLowerCase().includes(q) ||
      a.content.toLowerCase().includes(q) ||
      a.reporter.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q));
    const matchesCat = selectedCatFilter === 'all' || a.categorySlug === selectedCatFilter;
    return matchesQuery && matchesCat;
  });

  const heading =
    mode === 'category'
      ? category?.name || value
      : mode === 'author'
      ? value
      : value
      ? `“${value}” এর অনুসন্ধান ফলাফল`
      : 'সংবাদ অনুসন্ধান';

  const subtitle =
    mode === 'category'
      ? category?.description || ''
      : mode === 'author'
      ? `${settings.siteName}-এ প্রকাশিত সকল প্রতিবেদন`
      : `মোট ${toBengaliNumber(filtered.length)}টি সংবাদ পাওয়া গেছে`;

  return (
    <main className="max-w-[1280px] mx-auto px-4 md:px-6 py-10 min-h-[60vh]">
      <header className="pb-6 mb-8 border-b-2 border-slate-950 dark:border-slate-200">
        <div className="text-xs text-red-700 dark:text-red-400 font-medium mb-1">
          {mode === 'category' ? 'সংবাদ বিভাগ' : mode === 'author' ? 'প্রতিবেদক প্রোফাইল' : 'অনুসন্ধান'}
        </div>
        <h1 className="font-serif text-3xl md:text-4xl font-bold text-slate-950 dark:text-white">
          {heading}
        </h1>
        {subtitle && (
          <p className="mt-2 text-sm md:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            {subtitle}
          </p>
        )}

        {subCategories.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {subCategories.map((sub) => (
              <button
                key={sub.slug}
                type="button"
                onClick={() => onNavigate(`/category/${sub.slug}`)}
                className="px-3.5 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-red-700 hover:text-white transition-colors rounded-sm cursor-pointer"
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}

        {mode === 'search' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onNavigate(`/search?q=${encodeURIComponent(queryInput.trim())}`);
            }}
            className="mt-5 flex flex-col sm:flex-row gap-3 max-w-2xl"
          >
            <div className="flex-1 flex items-center gap-2 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="সংবাদের শিরোনাম বা বিষয় লিখুন..."
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </div>
            <select
              value={selectedCatFilter}
              onChange={(e) => setSelectedCatFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 rounded-sm"
            >
              <option value="all">সকল বিভাগ</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium bg-red-700 hover:bg-red-800 text-white rounded-sm whitespace-nowrap cursor-pointer"
            >
              খুঁজুন
            </button>
          </form>
        )}
      </header>

      {filtered.length === 0 ? (
        <div className="py-16 text-center text-slate-500 dark:text-slate-400">
          <p className="text-lg font-serif">এই বিভাগে বা অনুসন্ধানে কোনো সংবাদ পাওয়া যায়নি।</p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-4 text-sm font-medium text-red-700 dark:text-red-400 underline underline-offset-4 cursor-pointer"
          >
            প্রচ্ছদে ফিরে যান
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((article) => (
            <article
              key={article.id}
              onClick={() => onNavigate(`/news/${article.slug}`)}
              className="group cursor-pointer flex flex-col"
            >
              <PortalImage
                src={article.featuredImage}
                alt={article.featuredImageAlt || article.title}
                aspectClass="aspect-[16/10]"
                categoryLabel={getCategoryName(article.categorySlug)}
              />
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-red-700 dark:text-red-400">
                  {getCategoryName(article.categorySlug)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatRelativeBengaliTime(article.publishedAt)}</span>
              </div>
              <h2 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-slate-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                {article.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {article.excerpt}
              </p>
              <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                {article.reporter}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
