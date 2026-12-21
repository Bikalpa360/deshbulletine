import type { Category, SiteSettings } from '../types/cms.ts';
import { isSafeHref } from '../lib/bengali.ts';

interface FooterProps {
  settings: SiteSettings;
  categories: Category[];
  onNavigate: (path: string) => void;
}

export function Footer({ settings, categories, onNavigate }: FooterProps) {
  const topCats = categories.filter((c) => !c.parentSlug).slice(0, 8);

  return (
    <footer className="bg-slate-950 text-slate-200 border-t-4 border-red-700 mt-16 no-print">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <span className="w-8 h-8 rounded-sm bg-red-700 text-white flex items-center justify-center font-serif font-bold text-lg">
                দে
              </span>
              <span className="font-serif text-2xl font-bold text-white">{settings.siteName}</span>
            </button>
            <p className="text-sm text-slate-300 leading-relaxed">{settings.footer.aboutSummary}</p>
            <p className="text-xs text-slate-400">{settings.tagline}</p>
          </div>

          {/* Column 2: Categories */}
          <div>
            <h3 className="text-sm font-semibold text-white pb-3 mb-3 border-b border-slate-800">
              সংবাদ বিভাগ
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-slate-300">
              {topCats.map((cat) => (
                <li key={cat.slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/category/${cat.slug}`)}
                    className="hover:text-red-400 transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Policies & Links */}
          <div>
            <h3 className="text-sm font-semibold text-white pb-3 mb-3 border-b border-slate-800">
              গুরুত্বপূর্ণ লিংক
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {[
                { label: 'আমাদের সম্পর্কে', path: '/about' },
                { label: 'যোগাযোগ', path: '/contact' },
                { label: 'সম্পাদকীয় নীতিমালা', path: '/editorial-policy' },
                { label: 'বিজ্ঞাপন নীতিমালা', path: '/advertisement-policy' },
                { label: 'গোপনীয়তা নীতি', path: '/privacy-policy' },
                { label: 'শর্তাবলি', path: '/terms' },
                { label: 'দাবিত্যাগ', path: '/disclaimer' },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.path)}
                    className="hover:text-red-400 transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Editorial & Contact */}
          <div className="space-y-3 text-sm text-slate-300">
            <h3 className="text-sm font-semibold text-white pb-3 mb-3 border-b border-slate-800">
              যোগাযোগ ও সম্পাদকীয়
            </h3>
            <p>
              <span className="text-slate-400">সম্পাদক: </span>
              {settings.editorName}
            </p>
            <p>
              <span className="text-slate-400">প্রকাশক: </span>
              {settings.publisherName}
            </p>
            <p className="leading-relaxed">{settings.address}</p>
            <p className="tabular-nums">ফোন: {settings.phone}</p>
            <p>ইমেইল: {settings.email}</p>
            <div className="flex items-center gap-4 pt-2 text-xs text-slate-300">
              {isSafeHref(settings.social.facebook) && (
                <a
                  href={settings.social.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-red-400 underline underline-offset-4"
                >
                  ফেসবুক পেজ
                </a>
              )}
              {isSafeHref(settings.social.youtube) && (
                <a
                  href={settings.social.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-red-400 underline underline-offset-4"
                >
                  ইউটিউব চ্যানেল
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>{settings.copyrightText}</p>
          <p>{settings.footer.editorialNote}</p>
        </div>
      </div>
    </footer>
  );
}
