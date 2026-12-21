import { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import type { Article, PortalData } from '../types/cms.ts';
import {
  estimateReadingMinutes,
  formatBengaliDateTime,
  formatRelativeBengaliTime,
  toBengaliNumber,
} from '../lib/bengali.ts';
import { trackArticleView } from '../lib/api.ts';
import { applyArticleSeo } from '../lib/seo.ts';
import { AdSlot } from '../components/AdSlot.tsx';
import { PortalImage } from '../components/PortalImage.tsx';
import { SafeRichText } from '../components/SafeRichText.tsx';

interface ArticlePageProps {
  slug: string;
  data: PortalData;
  onNavigate: (path: string) => void;
}

export function ArticlePage({ slug, data, onNavigate }: ArticlePageProps) {
  const { articles, categories, settings, ads } = data;
  const article = articles.find((a) => a.slug === slug);
  const [copied, setCopied] = useState(false);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption: string } | null>(null);

  const category = article ? categories.find((c) => c.slug === article.categorySlug) : undefined;

  useEffect(() => {
    if (!article) return;
    applyArticleSeo(article, settings, category);
    trackArticleView(article.slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [article?.slug]);

  if (!article) {
    return (
      <main className="max-w-[900px] mx-auto px-4 md:px-6 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-slate-950 dark:text-white">
          সংবাদটি পাওয়া যায়নি
        </h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          সম্ভবত সংবাদটি সরিয়ে নেওয়া হয়েছে অথবা লিংকটি সঠিক নয়।
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-sm cursor-pointer"
        >
          প্রচ্ছদে ফিরে যান
        </button>
      </main>
    );
  }

  const shareUrl = `${window.location.origin}/news/${article.slug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(article.title);

  const related = articles
    .filter((a) => a.id !== article.id && a.categorySlug === article.categorySlug)
    .slice(0, 3);
  const popular = [...articles]
    .filter((a) => a.id !== article.id)
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 5);

  const contentParts = article.content.split(/\n{2,}/).filter((p) => p.trim());
  const midpoint = Math.max(2, Math.floor(contentParts.length / 2));
  const firstHalf = contentParts.slice(0, midpoint).join('\n\n');
  const secondHalf = contentParts.slice(midpoint).join('\n\n');

  const fontSizeClass =
    fontScale === 'sm' ? 'text-[15px]' : fontScale === 'lg' ? 'text-[20px]' : 'text-[17.5px]';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const openShare = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer,width=640,height=520');
  };

  return (
    <main className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 pb-12">
      {/* Breadcrumb */}
      <nav aria-label="অবস্থান" className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-5 no-print">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
        >
          প্রচ্ছদ
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        {category && (
          <>
            <button
              type="button"
              onClick={() => onNavigate(`/category/${category.slug}`)}
              className="hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
            >
              {category.name}
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
          </>
        )}
        <span className="text-slate-700 dark:text-slate-300 truncate">{article.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main Reading Column */}
        <article className="lg:col-span-8">
          <div className="text-sm font-semibold text-red-700 dark:text-red-400 mb-2">
            {category?.name || article.categorySlug}
          </div>

          <h1 className="font-serif text-[clamp(1.75rem,3.4vw,2.75rem)] font-bold leading-[1.24] text-slate-950 dark:text-white">
            {article.title}
          </h1>

          {article.subtitle && (
            <p className="mt-3 text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              {article.subtitle}
            </p>
          )}

          {/* Byline & Timestamps */}
          <div className="mt-5 py-4 border-y border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm">
              <div className="font-semibold text-slate-950 dark:text-white">
                <button
                  type="button"
                  onClick={() => onNavigate(`/author/${encodeURIComponent(article.reporter)}`)}
                  className="hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  {article.reporter}
                </button>
                {article.reporterRole && (
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    {' '}
                    · {article.reporterRole}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>প্রকাশ: {formatBengaliDateTime(article.publishedAt)}</span>
                {article.updatedAt && article.updatedAt !== article.publishedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>হালনাগাদ: {formatBengaliDateTime(article.updatedAt)}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>পড়তে সময় {toBengaliNumber(estimateReadingMinutes(article.content))} মিনিট</span>
              </div>
            </div>

            {/* Font size + Share Actions */}
            <div className="flex flex-wrap items-center gap-2 no-print">
              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-sm overflow-hidden mr-1">
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontScale(sz)}
                    className={`px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      fontScale === sz
                        ? 'bg-slate-950 text-white dark:bg-slate-200 dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sz === 'sm' ? 'অ-' : sz === 'md' ? 'অ' : 'অ+'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-sm flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'কপি হয়েছে' : 'লিংক'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                aria-label="প্রিন্ট করুন"
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>প্রিন্ট</span>
              </button>
            </div>
          </div>

          {/* Social Share Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs no-print">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mr-1">
              <Share2 className="w-3.5 h-3.5" />
              শেয়ার করুন:
            </span>
            <button
              type="button"
              onClick={() =>
                openShare(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`)
              }
              className="px-3 py-1.5 bg-[#1877F2] text-white rounded-sm hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              Facebook
            </button>
            <button
              type="button"
              onClick={() =>
                openShare(`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`)
              }
              className="px-3 py-1.5 bg-[#128C7E] text-white rounded-sm hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              WhatsApp
            </button>
            <button
              type="button"
              onClick={() =>
                openShare(`https://www.facebook.com/dialog/send?link=${encodedUrl}&redirect_uri=${encodedUrl}`)
              }
              className="px-3 py-1.5 bg-[#0084FF] text-white rounded-sm hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              Messenger
            </button>
          </div>

          {/* Featured Image */}
          <figure className="mt-6 mb-8">
            <PortalImage
              src={article.featuredImage}
              alt={article.featuredImageAlt || article.title}
              aspectClass="aspect-[16/9]"
              categoryLabel={category?.name}
              priority
            />
            {article.featuredImageCaption && (
              <figcaption className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {article.featuredImageCaption}
              </figcaption>
            )}
          </figure>

          {/* Article Body */}
          <div className="max-w-[70ch]">
            <SafeRichText content={firstHalf} fontSizeClass={fontSizeClass} />
            {secondHalf && (
              <>
                <AdSlot ads={ads} location="in-article" className="my-8" />
                <SafeRichText content={secondHalf} fontSizeClass={fontSizeClass} />
              </>
            )}
          </div>

          {/* Gallery */}
          {article.gallery && article.gallery.length > 0 && (
            <section className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800">
              <h2 className="font-serif text-lg font-bold text-slate-950 dark:text-white mb-4">
                ছবি গ্যালারি
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {article.gallery.map((img, i) => (
                  <figure
                    key={i}
                    onClick={() => setLightboxImage({ url: img.url, caption: img.caption })}
                    className="group cursor-pointer"
                  >
                    <PortalImage src={img.url} alt={img.alt || img.caption || article.title} aspectClass="aspect-[4/3]" />
                    {img.caption && (
                      <figcaption className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {/* Tags */}
          {article.tags && article.tags.length > 0 && (
            <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-200">বিষয়:</span>
              {article.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onNavigate(`/search?q=${encodeURIComponent(tag)}`)}
                  className="hover:text-red-700 dark:hover:text-red-400 underline underline-offset-4 cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          )}

          <AdSlot ads={ads} location="below-article" className="mt-8" />

          {/* Related News */}
          {related.length > 0 && (
            <section className="mt-12 pt-6 border-t-2 border-slate-950 dark:border-slate-200 no-print">
              <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white mb-5">
                আরও পড়ুন
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {related.map((rel) => (
                  <article
                    key={rel.id}
                    onClick={() => onNavigate(`/news/${rel.slug}`)}
                    className="group cursor-pointer"
                  >
                    <PortalImage
                      src={rel.featuredImage}
                      alt={rel.title}
                      aspectClass="aspect-[4/3]"
                      categoryLabel={category?.name}
                    />
                    <h3 className="mt-2.5 font-serif text-base font-semibold leading-snug text-slate-900 dark:text-slate-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                      {rel.title}
                    </h3>
                  </article>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Sidebar */}
        <aside className="lg:col-span-4 lg:border-l lg:border-slate-200 dark:lg:border-slate-800 lg:pl-7 space-y-8 no-print">
          <div>
            <h2 className="font-serif text-lg font-bold text-slate-950 dark:text-white pb-2.5 mb-3 border-b-2 border-slate-950 dark:border-slate-200">
              জনপ্রিয় সংবাদ
            </h2>
            <ol className="divide-y divide-slate-200 dark:divide-slate-800">
              {popular.map((item, idx) => (
                <li
                  key={item.id}
                  onClick={() => onNavigate(`/news/${item.slug}`)}
                  className="group py-3.5 flex items-start gap-3 cursor-pointer"
                >
                  <span className="font-serif text-xl font-bold text-slate-300 dark:text-slate-600 tabular-nums w-6 shrink-0">
                    {toBengaliNumber(idx + 1)}
                  </span>
                  <div>
                    <h3 className="font-serif text-[15px] font-medium leading-snug text-slate-900 dark:text-slate-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                      {item.title}
                    </h3>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatRelativeBengaliTime(item.publishedAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <AdSlot ads={ads} location="sidebar" />
        </aside>
      </div>

      {/* Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="বন্ধ করুন"
                className="p-2 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.caption}
              className="w-full max-h-[80vh] object-contain"
            />
            {lightboxImage.caption && (
              <p className="mt-3 text-center text-sm text-slate-300">{lightboxImage.caption}</p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
