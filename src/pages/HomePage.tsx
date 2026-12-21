import { useState } from 'react';
import { ChevronRight, Play, X } from 'lucide-react';
import type { Article, Category, PortalData } from '../types/cms.ts';
import { formatRelativeBengaliTime, toBengaliNumber } from '../lib/bengali.ts';
import { AdSlot } from '../components/AdSlot.tsx';
import { PortalImage } from '../components/PortalImage.tsx';

interface HomePageProps {
  data: PortalData;
  onNavigate: (path: string) => void;
}

export function HomePage({ data, onNavigate }: HomePageProps) {
  const { articles, categories, settings, ads } = data;
  const sections = settings.homepageSections;
  const [sidebarTab, setSidebarTab] = useState<'latest' | 'popular'>('latest');
  const [videoModal, setVideoModal] = useState<Article | null>(null);

  const getCategoryName = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name || slug;

  const featuredPool = articles.filter((a) => a.isFeatured);
  const leadStory = featuredPool[0] || articles[0];
  const secondaryFeatured = (featuredPool.length > 1 ? featuredPool.slice(1, 4) : articles.slice(1, 4)).filter(
    (a) => a.id !== leadStory?.id
  );

  const latestList = articles.slice(0, 7);
  const mostReadList = [...articles]
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 7);
  const editorsChoice = articles.filter((a) => a.isEditorsChoice).slice(0, 4);
  const videoArticles = articles.filter((a) => a.isVideo).slice(0, 3);

  const byCategory = (slug: string, includeSubcategories = false) =>
    articles.filter(
      (a) =>
        a.categorySlug === slug ||
        (includeSubcategories && a.subcategorySlug && categories.some((c) => c.slug === a.subcategorySlug && c.parentSlug === slug))
    );

  const SectionHeader = ({
    title,
    slug,
    subLinks,
  }: {
    title: string;
    slug?: string;
    subLinks?: Category[];
  }) => (
    <div className="flex items-end justify-between gap-4 pb-2.5 mb-5 border-b-2 border-slate-950 dark:border-slate-200">
      <div className="flex items-baseline gap-4 min-w-0">
        <h2 className="font-serif text-xl md:text-2xl font-bold text-slate-950 dark:text-white leading-none whitespace-nowrap">
          {title}
        </h2>
        {subLinks && subLinks.length > 0 && (
          <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            {subLinks.map((sub) => (
              <button
                key={sub.slug}
                type="button"
                onClick={() => onNavigate(`/category/${sub.slug}`)}
                className="hover:text-red-700 dark:hover:text-red-400 transition-colors whitespace-nowrap cursor-pointer"
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {slug && (
        <button
          type="button"
          onClick={() => onNavigate(`/category/${slug}`)}
          className="flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>সব খবর</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  const CompactArticleRow = ({ article }: { article: Article }) => (
    <article
      onClick={() => onNavigate(`/news/${article.slug}`)}
      className="group py-3.5 first:pt-0 last:pb-0 cursor-pointer"
    >
      <div className="text-xs text-red-700 dark:text-red-400 font-medium mb-1">
        {getCategoryName(article.categorySlug)}
      </div>
      <h3 className="font-serif text-[16px] font-semibold leading-snug text-slate-900 dark:text-slate-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
        {article.title}
      </h3>
      <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>{article.reporter}</span>
        <span aria-hidden="true">·</span>
        <span>{formatRelativeBengaliTime(article.publishedAt)}</span>
      </div>
    </article>
  );

  const nationalSubs = categories.filter((c) => c.parentSlug === 'national');

  return (
    <main className="max-w-[1280px] mx-auto px-4 md:px-6 pt-5 pb-8">
      {/* Below-navigation Adsterra banner */}
      <AdSlot ads={ads} location="below-nav" />

      {/* Hero Lead + Sidebar */}
      {sections.featuredLead && leadStory && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-slate-200 dark:border-slate-800">
          {/* Main Column (8/12) */}
          <div className={sections.showSidebar ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <article
              onClick={() => onNavigate(`/news/${leadStory.slug}`)}
              className="group cursor-pointer"
            >
              <PortalImage
                src={leadStory.featuredImage}
                alt={leadStory.featuredImageAlt || leadStory.title}
                aspectClass="aspect-[16/9]"
                categoryLabel={getCategoryName(leadStory.categorySlug)}
                priority
              />
              <div className="mt-4">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-red-700 dark:text-red-400">
                    {getCategoryName(leadStory.categorySlug)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeBengaliTime(leadStory.publishedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(`/author/${encodeURIComponent(leadStory.reporter)}`);
                    }}
                    className="hover:underline cursor-pointer"
                  >
                    {leadStory.reporter}
                  </button>
                </div>
                <h1 className="mt-2 font-serif text-[clamp(1.65rem,3vw,2.5rem)] font-bold leading-[1.24] text-slate-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                  {leadStory.title}
                </h1>
                {leadStory.subtitle && (
                  <p className="mt-2 text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-[68ch]">
                    {leadStory.subtitle}
                  </p>
                )}
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-[70ch]">
                  {leadStory.excerpt}
                </p>
              </div>
            </article>

            {/* Secondary Featured Cards */}
            {secondaryFeatured.length > 0 && (
              <div className="mt-7 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-6">
                {secondaryFeatured.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => onNavigate(`/news/${item.slug}`)}
                    className="group flex flex-col cursor-pointer"
                  >
                    <PortalImage
                      src={item.featuredImage}
                      alt={item.featuredImageAlt || item.title}
                      aspectClass="aspect-[4/3]"
                      categoryLabel={getCategoryName(item.categorySlug)}
                    />
                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-red-700 dark:text-red-400">
                        {getCategoryName(item.categorySlug)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeBengaliTime(item.publishedAt)}</span>
                    </div>
                    <h2 className="mt-1.5 font-serif text-[17px] font-semibold leading-snug text-slate-950 dark:text-slate-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                      {item.title}
                    </h2>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Right Rail: Latest / Most Read + Sidebar Ad */}
          {sections.showSidebar && (
            <aside className="lg:col-span-4 lg:border-l lg:border-slate-200 dark:lg:border-slate-800 lg:pl-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center border-b-2 border-slate-950 dark:border-slate-200">
                  {sections.latestNews && (
                    <button
                      type="button"
                      onClick={() => setSidebarTab('latest')}
                      className={`flex-1 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                        sidebarTab === 'latest'
                          ? 'bg-slate-950 text-white dark:bg-slate-100 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      সর্বশেষ সংবাদ
                    </button>
                  )}
                  {sections.mostRead && (
                    <button
                      type="button"
                      onClick={() => setSidebarTab('popular')}
                      className={`flex-1 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                        sidebarTab === 'popular'
                          ? 'bg-slate-950 text-white dark:bg-slate-100 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      সর্বাধিক পঠিত
                    </button>
                  )}
                </div>

                <ol className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {(sidebarTab === 'latest' ? latestList : mostReadList).map((article, idx) => (
                    <li
                      key={article.id}
                      onClick={() => onNavigate(`/news/${article.slug}`)}
                      className="group py-3.5 flex items-start gap-3 cursor-pointer"
                    >
                      <span className="font-serif text-xl font-bold text-slate-300 dark:text-slate-600 tabular-nums w-6 shrink-0 leading-tight">
                        {toBengaliNumber(idx + 1)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-serif text-[15px] font-medium leading-snug text-slate-900 dark:text-slate-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                          {article.title}
                        </h3>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{getCategoryName(article.categorySlug)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {sidebarTab === 'popular'
                              ? `${toBengaliNumber(article.views.toLocaleString('en-US'))} পাঠক`
                              : formatRelativeBengaliTime(article.publishedAt)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <AdSlot ads={ads} location="sidebar" className="my-0" />
            </aside>
          )}
        </section>
      )}

      <AdSlot ads={ads} location="homepage-top" />

      {/* National News */}
      {sections.national && (
        <section className="pt-10 pb-8">
          <SectionHeader title="জাতীয়" slug="national" subLinks={nationalSubs} />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {byCategory('national', true)
              .slice(0, 2)
              .map((article) => (
                <article
                  key={article.id}
                  onClick={() => onNavigate(`/news/${article.slug}`)}
                  className="group md:col-span-4 cursor-pointer flex flex-col"
                >
                  <PortalImage
                    src={article.featuredImage}
                    alt={article.featuredImageAlt || article.title}
                    aspectClass="aspect-[4/3]"
                    categoryLabel="জাতীয়"
                  />
                  <h3 className="mt-3 font-serif text-lg font-semibold leading-snug text-slate-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                    {article.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                    {article.excerpt}
                  </p>
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {article.reporter} · {formatRelativeBengaliTime(article.publishedAt)}
                  </div>
                </article>
              ))}
            <div className="md:col-span-4 md:border-l md:border-slate-200 dark:md:border-slate-800 md:pl-6 divide-y divide-slate-200 dark:divide-slate-800">
              {articles.slice(2, 6).map((art) => (
                <CompactArticleRow key={art.id} article={art} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Three-Column Desk Band: Politics, International, Economy */}
      {(sections.politics || sections.international || sections.economy) && (
        <section className="py-8 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 dark:border-slate-800">
          {sections.politics && (
            <div>
              <SectionHeader title="রাজনীতি" slug="politics" />
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {byCategory('politics').length > 0 ? (
                  byCategory('politics')
                    .slice(0, 3)
                    .map((a) => <CompactArticleRow key={a.id} article={a} />)
                ) : (
                  <p className="text-sm text-slate-500">নতুন সংবাদ শীঘ্রই যুক্ত হবে।</p>
                )}
              </div>
            </div>
          )}
          {sections.international && (
            <div>
              <SectionHeader title="আন্তর্জাতিক" slug="international" />
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {byCategory('international').length > 0 ? (
                  byCategory('international')
                    .slice(0, 3)
                    .map((a) => <CompactArticleRow key={a.id} article={a} />)
                ) : (
                  <p className="text-sm text-slate-500">নতুন সংবাদ শীঘ্রই যুক্ত হবে।</p>
                )}
              </div>
            </div>
          )}
          {sections.economy && (
            <div>
              <SectionHeader title="অর্থনীতি" slug="economy" />
              {byCategory('economy')[0] && (
                <article
                  onClick={() => onNavigate(`/news/${byCategory('economy')[0].slug}`)}
                  className="group cursor-pointer"
                >
                  <PortalImage
                    src={byCategory('economy')[0].featuredImage}
                    alt={byCategory('economy')[0].title}
                    aspectClass="aspect-[16/10]"
                    categoryLabel="অর্থনীতি"
                  />
                  <h3 className="mt-3 font-serif text-lg font-semibold leading-snug text-slate-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                    {byCategory('economy')[0].title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                    {byCategory('economy')[0].excerpt}
                  </p>
                </article>
              )}
            </div>
          )}
        </section>
      )}

      <AdSlot ads={ads} location="between-sections" />

      {/* Sports & Entertainment Pair */}
      {(sections.sports || sections.entertainment) && (
        <section className="py-8 grid grid-cols-1 lg:grid-cols-2 gap-10">
          {sections.sports && (
            <div>
              <SectionHeader title="খেলাধুলা" slug="sports" />
              {byCategory('sports')[0] && (
                <article
                  onClick={() => onNavigate(`/news/${byCategory('sports')[0].slug}`)}
                  className="group cursor-pointer"
                >
                  <PortalImage
                    src={byCategory('sports')[0].featuredImage}
                    alt={byCategory('sports')[0].title}
                    aspectClass="aspect-[16/10]"
                    categoryLabel="খেলাধুলা"
                  />
                  <h3 className="mt-3 font-serif text-2xl font-bold leading-snug text-slate-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                    {byCategory('sports')[0].title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {byCategory('sports')[0].excerpt}
                  </p>
                </article>
              )}
            </div>
          )}
          {sections.entertainment && (
            <div>
              <SectionHeader title="বিনোদন ও সংস্কৃতি" slug="entertainment" />
              {byCategory('entertainment')[0] && (
                <article
                  onClick={() => onNavigate(`/news/${byCategory('entertainment')[0].slug}`)}
                  className="group cursor-pointer"
                >
                  <PortalImage
                    src={byCategory('entertainment')[0].featuredImage}
                    alt={byCategory('entertainment')[0].title}
                    aspectClass="aspect-[16/10]"
                    categoryLabel="বিনোদন"
                  />
                  <h3 className="mt-3 font-serif text-2xl font-bold leading-snug text-slate-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                    {byCategory('entertainment')[0].title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {byCategory('entertainment')[0].excerpt}
                  </p>
                </article>
              )}
            </div>
          )}
        </section>
      )}

      {/* Technology, Health, Education */}
      {(sections.technology || sections.health || sections.education) && (
        <section className="py-8 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 dark:border-slate-800">
          {sections.technology && (
            <div>
              <SectionHeader title="প্রযুক্তি" slug="technology" />
              {byCategory('technology')[0] && (
                <article
                  onClick={() => onNavigate(`/news/${byCategory('technology')[0].slug}`)}
                  className="group cursor-pointer"
                >
                  <PortalImage
                    src={byCategory('technology')[0].featuredImage}
                    alt={byCategory('technology')[0].title}
                    aspectClass="aspect-[16/10]"
                    categoryLabel="প্রযুক্তি"
                  />
                  <h3 className="mt-3 font-serif text-lg font-semibold leading-snug text-slate-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                    {byCategory('technology')[0].title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                    {byCategory('technology')[0].excerpt}
                  </p>
                </article>
              )}
            </div>
          )}
          {sections.health && (
            <div>
              <SectionHeader title="স্বাস্থ্য" slug="health" />
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {byCategory('health').map((a) => (
                  <CompactArticleRow key={a.id} article={a} />
                ))}
              </div>
            </div>
          )}
          {sections.education && (
            <div>
              <SectionHeader title="শিক্ষা" slug="education" />
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {byCategory('education').map((a) => (
                  <CompactArticleRow key={a.id} article={a} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Editor's Choice Showcase */}
      {sections.editorsChoice && editorsChoice.length > 0 && (
        <section className="my-8 bg-slate-950 dark:bg-slate-900 text-white px-5 md:px-8 py-8 md:py-10 rounded-sm">
          <div className="flex items-end justify-between pb-3 mb-6 border-b border-slate-700">
            <h2 className="font-serif text-2xl font-bold text-white">সম্পাদকের পছন্দ</h2>
            <span className="text-xs text-slate-400">নির্বাচিত বিশেষ প্রতিবেদন</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {editorsChoice.map((item) => (
              <article
                key={item.id}
                onClick={() => onNavigate(`/news/${item.slug}`)}
                className="group cursor-pointer flex flex-col"
              >
                <div className="text-xs text-red-400 font-medium mb-1.5">
                  {getCategoryName(item.categorySlug)}
                </div>
                <h3 className="font-serif text-[17px] font-semibold leading-snug text-white group-hover:text-red-300 transition-colors">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {item.excerpt}
                </p>
                <div className="mt-3 pt-2 text-xs text-slate-400 border-t border-slate-800">
                  {item.reporter} · {formatRelativeBengaliTime(item.publishedAt)}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Video News */}
      {sections.videoNews && videoArticles.length > 0 && (
        <section className="py-8">
          <SectionHeader title="ভিডিও সংবাদ" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {videoArticles.map((item) => (
              <article
                key={item.id}
                onClick={() => setVideoModal(item)}
                className="group cursor-pointer"
              >
                <div className="relative overflow-hidden">
                  <PortalImage
                    src={item.featuredImage}
                    alt={item.title}
                    aspectClass="aspect-[16/9]"
                    categoryLabel="ভিডিও"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-center justify-center">
                    <span className="w-12 h-12 rounded-full bg-red-700/95 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </div>
                  {item.videoDuration && (
                    <span className="absolute bottom-2.5 right-2.5 bg-black/80 text-white text-xs px-2 py-0.5 tabular-nums">
                      {item.videoDuration}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-serif text-[17px] font-semibold leading-snug text-slate-950 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                  {item.title}
                </h3>
              </article>
            ))}
          </div>
        </section>
      )}

      <AdSlot ads={ads} location="footer" />

      {/* Video Preview Modal */}
      {videoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setVideoModal(null)}
        >
          <div
            className="bg-slate-950 text-white max-w-2xl w-full rounded-sm overflow-hidden border border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <span className="text-sm font-medium truncate pr-4">{videoModal.title}</span>
              <button
                type="button"
                onClick={() => setVideoModal(null)}
                aria-label="বন্ধ করুন"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative aspect-[16/9] bg-black flex flex-col items-center justify-center p-6 text-center">
              <PortalImage
                src={videoModal.featuredImage}
                alt={videoModal.title}
                aspectClass="aspect-[16/9]"
                className="absolute inset-0 w-full h-full opacity-40"
              />
              <div className="relative z-10 max-w-md space-y-3">
                <p className="text-base font-serif">{videoModal.subtitle || videoModal.excerpt}</p>
                <button
                  type="button"
                  onClick={() => {
                    const slug = videoModal.slug;
                    setVideoModal(null);
                    onNavigate(`/news/${slug}`);
                  }}
                  className="px-5 py-2 text-sm font-medium bg-red-700 hover:bg-red-600 text-white rounded-sm cursor-pointer"
                >
                  বিস্তারিত সংবাদ পড়ুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
