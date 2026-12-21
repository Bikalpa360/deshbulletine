import { useState, type FormEvent } from 'react';
import {
  ChevronDown,
  Lock,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { NavItem, SiteSettings } from '../types/cms.ts';
import { formatBengaliDate, formatEnglishDate, isSafeHref } from '../lib/bengali.ts';

interface HeaderProps {
  settings: SiteSettings;
  navigation: NavItem[];
  currentPath: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

export function Header({
  settings,
  navigation,
  currentPath,
  isDark,
  onToggleTheme,
  onNavigate,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const visibleNav = navigation
    .filter((item) => item.enabled)
    .sort((a, b) => a.order - b.order);

  const today = new Date();

  const handleNavClick = (item: NavItem) => {
    setMobileOpen(false);
    setOpenDropdown(null);
    if (item.type === 'home' || item.slug === '/') {
      onNavigate('/');
    } else if (item.type === 'category') {
      onNavigate(`/category/${item.slug}`);
    } else if (item.type === 'page') {
      onNavigate(`/${item.slug.replace(/^\/+/, '')}`);
    } else if (isSafeHref(item.slug)) {
      window.open(item.slug, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    setMobileOpen(false);
    onNavigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="w-full bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 no-print">
      {/* Top Utility Date Bar */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900/70">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 h-9 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
              {formatBengaliDate(today)}
            </span>
            {settings.showEnglishDate && (
              <>
                <span aria-hidden="true" className="hidden sm:inline text-slate-400">
                  ·
                </span>
                <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {formatEnglishDate(today)}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {settings.header.showThemeToggle && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'হালকা মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
                className="flex items-center gap-1.5 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isDark ? 'হালকা' : 'ডার্ক'}</span>
              </button>
            )}
            {settings.header.showSearch && (
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="সংবাদ খুঁজুন"
                className="flex items-center gap-1.5 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">অনুসন্ধান</span>
              </button>
            )}
            {settings.header.showAdminLink && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200 hover:text-red-700 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>অ্যাডমিন</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Masthead */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-4 md:py-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="মেনু খুলুন"
          className="lg:hidden p-2 -ml-2 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex flex-col items-center lg:items-start text-center lg:text-left mx-auto lg:mx-0 group cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-sm bg-slate-950 dark:bg-red-700 text-white flex items-center justify-center font-serif font-bold text-lg shrink-0"
              aria-hidden="true"
            >
              দে
            </span>
            <span className="font-serif text-3xl md:text-4xl font-bold tracking-tight text-slate-950 dark:text-white leading-none">
              {settings.siteName}
            </span>
          </div>
          <span className="mt-1.5 text-xs md:text-[13px] text-slate-600 dark:text-slate-400 tracking-normal">
            {settings.tagline}
          </span>
        </button>

        <div className="hidden lg:flex items-center gap-6 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          {isSafeHref(settings.social.facebook) && (
            <a
              href={settings.social.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              ফেসবুক
            </a>
          )}
          {isSafeHref(settings.social.youtube) && (
            <a
              href={settings.social.youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              ইউটিউব
            </a>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            যোগাযোগ
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-950 dark:bg-red-700 hover:bg-red-700 dark:hover:bg-red-600 transition-colors rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            সংবাদ প্রকাশ
          </button>
        </div>

        {/* Mobile spacer to keep masthead centered */}
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          aria-label="অনুসন্ধান"
          className="lg:hidden p-2 -mr-2 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
        >
          <Search className="w-5 h-5" />
        </button>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-[1280px] mx-auto px-4 md:px-6 py-3 flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="শিরোনাম, বিষয় বা প্রতিবেদকের নাম লিখে খুঁজুন..."
              autoFocus
              className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              খুঁজুন
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="অনুসন্ধান বন্ধ করুন"
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Primary Newspaper Navigation Bar */}
      <nav
        aria-label="প্রধান মেনু"
        className={`hidden lg:block border-t-2 border-slate-950 dark:border-slate-200 bg-white dark:bg-slate-950 ${
          settings.header.sticky ? 'sticky top-0 z-30 shadow-sm shadow-slate-900/5' : ''
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 md:px-6">
          <ul className="flex items-center gap-6 h-11 text-[15px] font-medium">
            {visibleNav.map((item) => {
              const targetPath = item.type === 'home' ? '/' : `/category/${item.slug}`;
              const isActive =
                item.type === 'home'
                  ? currentPath === '/'
                  : currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
              const hasChildren = Boolean(item.children && item.children.some((c) => c.enabled));

              return (
                <li
                  key={item.id}
                  className="relative h-full flex items-center"
                  onMouseEnter={() => hasChildren && setOpenDropdown(item.id)}
                  onMouseLeave={() => hasChildren && setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className={`h-full flex items-center gap-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-red-700 text-red-700 dark:text-red-400'
                        : 'border-transparent text-slate-800 dark:text-slate-200 hover:text-red-700 dark:hover:text-red-400'
                    }`}
                  >
                    <span>{item.label}</span>
                    {hasChildren && <ChevronDown className="w-3.5 h-3.5 opacity-70" />}
                  </button>

                  {hasChildren && openDropdown === item.id && (
                    <div className="absolute left-0 top-full min-w-[180px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1.5 z-40">
                      {item.children
                        ?.filter((c) => c.enabled)
                        .sort((a, b) => a.order - b.order)
                        .map((child) => (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() => handleNavClick(child)}
                            className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-700 dark:hover:text-red-400 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {child.label}
                          </button>
                        ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Mobile Drawer Navigation */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 max-h-[75vh] overflow-y-auto">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleNav.map((item) => (
              <li key={item.id} className="py-2.5">
                <button
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className="w-full text-left text-base font-medium text-slate-900 dark:text-slate-100 hover:text-red-700 dark:hover:text-red-400"
                >
                  {item.label}
                </button>
                {item.children && item.children.some((c) => c.enabled) && (
                  <div className="mt-2 pl-4 flex flex-wrap gap-x-5 gap-y-2">
                    {item.children
                      .filter((c) => c.enabled)
                      .map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => handleNavClick(child)}
                          className="text-sm text-slate-600 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400"
                        >
                          {child.label}
                        </button>
                      ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('/admin');
              }}
              className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-slate-950 dark:bg-red-700 rounded-sm"
            >
              অ্যাডমিন প্যানেল
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('/contact');
              }}
              className="flex-1 py-2.5 px-4 text-sm font-medium text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-sm"
            >
              যোগাযোগ
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
