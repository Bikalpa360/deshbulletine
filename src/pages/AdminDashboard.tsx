import { useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderTree,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  MenuSquare,
  Plus,
  Radio,
  Settings,
  Trash2,
} from 'lucide-react';
import type { AdminOverview, Article, PortalData } from '../types/cms.ts';
import {
  deleteArticle,
  fetchAdminArticles,
  fetchAdminOverview,
  getAuthStatus,
  loginAdmin,
  logoutAdmin,
  setupAdmin,
} from '../lib/api.ts';
import { formatRelativeBengaliTime, toBengaliNumber } from '../lib/bengali.ts';
import { ArticleEditor } from './admin/ArticleEditor.tsx';
import {
  AdsManager,
  BreakingManager,
  CategoriesManager,
  DeploymentExportTab,
  NavigationManager,
  SettingsManager,
} from './admin/AdminSettingsTabs.tsx';

type AdminTab =
  | 'overview'
  | 'articles'
  | 'editor'
  | 'categories'
  | 'breaking'
  | 'navigation'
  | 'ads'
  | 'settings'
  | 'deploy';

interface AdminDashboardProps {
  portal: PortalData;
  onRefreshPortal: () => Promise<void>;
  onNavigate: (path: string) => void;
}

export function AdminDashboard({
  portal,
  onRefreshPortal,
  onNavigate,
}: AdminDashboardProps) {
  const [authLoading, setAuthLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [articleFilter, setArticleFilter] = useState<'all' | 'published' | 'draft' | 'scheduled' | 'unpublished'>('all');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAdminData = async () => {
    const [ov, list] = await Promise.all([fetchAdminOverview(), fetchAdminArticles()]);
    setOverview(ov);
    setArticles(list);
  };

  useEffect(() => {
    (async () => {
      try {
        const status = await getAuthStatus();
        setNeedsSetup(status.needsSetup);
        setAuthenticated(status.authenticated);
        setAdminEmail(status.email);
        if (status.authenticated) {
          await loadAdminData();
        }
      } catch {
        setAuthError('সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।');
      } finally {
        setAuthLoading(false);
      }
    })();
  }, []);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      if (needsSetup) {
        if (passwordInput !== confirmPassword) {
          setAuthError('পাসওয়ার্ড দুটি মেলেনি।');
          return;
        }
        const res = await setupAdmin(emailInput, passwordInput);
        setAdminEmail(res.email);
        setNeedsSetup(false);
        setAuthenticated(true);
      } else {
        const res = await loginAdmin(emailInput, passwordInput);
        setAdminEmail(res.email);
        setAuthenticated(true);
      }
      await loadAdminData();
      setPasswordInput('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'প্রবেশ করা যায়নি।');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setAuthenticated(false);
    setAdminEmail(null);
  };

  const handleDeleteArticle = async (art: Article) => {
    try {
      await deleteArticle(art.id);
      await loadAdminData();
      await onRefreshPortal();
      showToast(`“${art.title}” মুছে ফেলা হয়েছে।`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি।');
    }
  };

  const handleAfterSave = async (message: string) => {
    await loadAdminData();
    await onRefreshPortal();
    showToast(message);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
        অ্যাডমিন প্যানেল লোড হচ্ছে...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-sm shadow-sm">
          <div className="flex items-center gap-2.5 mb-2">
            <span className="w-8 h-8 bg-slate-950 dark:bg-red-700 text-white rounded-sm flex items-center justify-center font-serif font-bold">
              দে
            </span>
            <h1 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
              {portal.settings.siteName}
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>{needsSetup ? 'প্রথমবার অ্যাডমিন অ্যাকাউন্ট তৈরি করুন' : 'নিরাপদ অ্যাডমিন লগইন'}</span>
          </p>

          {needsSetup && (
            <p className="mb-4 text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 p-3 rounded-sm leading-relaxed">
              সার্ভারে কোনো পূর্বনির্ধারিত পাসওয়ার্ড রাখা হয়নি। আপনার নিজস্ব ইমেইল ও পাসওয়ার্ড সেট করে অ্যাডমিন প্যানেল সুরক্ষিত করুন (পাসওয়ার্ড সার্ভারে এনক্রিপ্টেড হ্যাশ হিসেবে সংরক্ষিত হবে)।
            </p>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <label className="block text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-200">অ্যাডমিন ইমেইল</span>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="admin@example.com"
                className="mt-1.5 w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-sm text-sm focus:outline-none focus:border-red-700"
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-200">পাসওয়ার্ড</span>
              <input
                type="password"
                required
                minLength={needsSetup ? 8 : 1}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={needsSetup ? 'অন্তত ৮ অক্ষরের শক্তিশালী পাসওয়ার্ড' : '••••••••'}
                className="mt-1.5 w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-sm text-sm focus:outline-none focus:border-red-700"
              />
            </label>

            {needsSetup && (
              <label className="block text-sm">
                <span className="font-medium text-slate-800 dark:text-slate-200">পাসওয়ার্ড নিশ্চিত করুন</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="পুনরায় পাসওয়ার্ড লিখুন"
                  className="mt-1.5 w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-sm text-sm focus:outline-none focus:border-red-700"
                />
              </label>
            )}

            {authError && (
              <p className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 px-3 py-2 rounded-sm">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-2.5 text-sm font-medium bg-slate-950 dark:bg-red-700 hover:bg-red-700 text-white rounded-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {authSubmitting
                ? 'যাচাই হচ্ছে...'
                : needsSetup
                ? 'অ্যাডমিন অ্যাকাউন্ট তৈরি ও প্রবেশ'
                : 'লগইন করুন'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
            >
              ← পোর্টালে ফিরে যান
            </button>
            <div className="flex items-center gap-3">
              <a href="/api/export-netlify-live" download="desh-bulletin-netlify-live-dist.zip" className="font-medium text-red-700 dark:text-red-400 hover:underline">
                Live ZIP (dist)
              </a>
              <span aria-hidden="true">·</span>
              <a href="/api/export-zip" download="desh-bulletin-netlify-source.zip" className="hover:text-red-700">
                Source ZIP
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filteredArticles = articles.filter((a) =>
    articleFilter === 'all' ? true : a.status === articleFilter
  );

  const navButtons: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
    { id: 'articles', label: 'সংবাদ ব্যবস্থাপনা', icon: FileText },
    { id: 'categories', label: 'বিভাগসমূহ', icon: FolderTree },
    { id: 'breaking', label: 'জরুরি সংবাদ', icon: Radio },
    { id: 'navigation', label: 'নেভিগেশন মেনু', icon: MenuSquare },
    { id: 'ads', label: 'বিজ্ঞাপন (Adsterra)', icon: Megaphone },
    { id: 'settings', label: 'ওয়েবসাইট সেটিংস', icon: Settings },
    { id: 'deploy', label: 'ডিপ্লয়মেন্ট ও ZIP', icon: Download },
  ];

  const statusLabel = (st: Article['status']) =>
    st === 'published'
      ? 'প্রকাশিত'
      : st === 'draft'
      ? 'খসড়া'
      : st === 'scheduled'
      ? 'শিডিউলড'
      : 'অপ্রকাশিত';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Admin Left Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-slate-950 text-slate-200 flex flex-col">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <span className="w-7 h-7 bg-red-700 text-white rounded-sm flex items-center justify-center font-serif font-bold">
              দে
            </span>
            <div className="text-left">
              <div className="font-serif font-bold text-base leading-none text-white">
                {portal.settings.siteName}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">অ্যাডমিন সিএমএস</div>
            </div>
          </button>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-x-auto lg:overflow-visible flex lg:block gap-1">
          {navButtons.map((btn) => {
            const Icon = btn.icon;
            const active = tab === btn.id || (btn.id === 'articles' && tab === 'editor');
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  setTab(btn.id);
                  if (btn.id !== 'editor') setEditingArticle(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-red-700 text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2.5 text-xs">
          <div className="text-slate-400 truncate">{adminEmail}</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex-1 py-1.5 px-2 bg-slate-800 hover:bg-slate-700 rounded-sm flex items-center justify-center gap-1 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>সাইট দেখুন</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 py-1.5 px-2 bg-slate-800 hover:bg-red-700 rounded-sm flex items-center justify-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>লগআউট</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 md:p-8">
        {toast && (
          <div className="mb-5 px-4 py-3 text-sm bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 rounded-sm">
            {toast}
          </div>
        )}

        {tab === 'overview' && overview && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl font-bold text-slate-950 dark:text-white">
                  সম্পাদকীয় ড্যাশবোর্ড
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {overview.gitSync.configured
                    ? `GitHub সংযুক্ত (${overview.gitSync.repo} · ${overview.gitSync.branch})`
                    : 'সকল পরিবর্তন সরাসরি content/*.json ফাইলে সংরক্ষিত হয় — ডিপ্লয়মেন্ট ট্যাব থেকে ZIP ডাউনলোড করুন।'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingArticle(null);
                  setTab('editor');
                }}
                className="px-4 py-2.5 text-sm font-medium bg-red-700 hover:bg-red-800 text-white rounded-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন সংবাদ লিখুন</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'প্রকাশিত সংবাদ', value: overview.totalPublished },
                { label: 'খসড়া সংবাদ', value: overview.totalDraft },
                { label: 'মোট বিভাগ', value: overview.totalCategories },
                { label: 'সক্রিয় জরুরি সংবাদ', value: overview.totalBreaking },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
                  <div className="mt-2 font-serif text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                    {toBengaliNumber(stat.value)}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-serif text-lg font-bold">সাম্প্রতিক সংবাদসমূহ</h2>
                <button
                  type="button"
                  onClick={() => setTab('articles')}
                  className="text-xs text-red-700 dark:text-red-400 hover:underline cursor-pointer"
                >
                  সব দেখুন
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {overview.recentArticles.map((art) => (
                  <div key={art.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-serif font-medium text-sm truncate">{art.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {statusLabel(art.status)} · {art.reporter} · {formatRelativeBengaliTime(art.updatedAt || art.publishedAt)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingArticle(art);
                        setTab('editor');
                      }}
                      className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-sm hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'articles' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-serif text-2xl font-bold">সংবাদ ব্যবস্থাপনা</h1>
              <button
                type="button"
                onClick={() => {
                  setEditingArticle(null);
                  setTab('editor');
                }}
                className="px-4 py-2 text-xs font-medium bg-red-700 hover:bg-red-800 text-white rounded-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> নতুন সংবাদ
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', 'published', 'draft', 'scheduled', 'unpublished'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setArticleFilter(f)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-sm border cursor-pointer ${
                    articleFilter === f
                      ? 'bg-slate-950 text-white border-slate-950 dark:bg-slate-100 dark:text-slate-950'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {f === 'all' ? 'সবগুলো' : statusLabel(f)}
                </button>
              ))}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">শিরোনাম</th>
                    <th className="px-4 py-3 font-medium">বিভাগ</th>
                    <th className="px-4 py-3 font-medium">অবস্থা</th>
                    <th className="px-4 py-3 font-medium text-right">পাঠক</th>
                    <th className="px-4 py-3 font-medium text-right">কার্যক্রম</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredArticles.map((art) => (
                    <tr key={art.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 max-w-md">
                        <div className="font-serif font-medium line-clamp-1">{art.title}</div>
                        <div className="text-xs text-slate-500">{art.reporter}</div>
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {portal.categories.find((c) => c.slug === art.categorySlug)?.name || art.categorySlug}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">{statusLabel(art.status)}</td>
                      <td className="px-4 py-3 text-xs text-right tabular-nums whitespace-nowrap">
                        {toBengaliNumber((art.views || 0).toLocaleString('en-US'))}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingArticle(art);
                            setTab('editor');
                          }}
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                          title="সম্পাদনা"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteArticle(art)}
                          className="p-1.5 text-red-600 hover:text-red-700 cursor-pointer ml-1"
                          title="মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'editor' && (
          <ArticleEditor
            initial={editingArticle}
            categories={portal.categories}
            onSaved={async (msg) => {
              await handleAfterSave(msg);
              setTab('articles');
            }}
            onCancel={() => setTab('articles')}
          />
        )}

        {tab === 'categories' && (
          <CategoriesManager initial={portal.categories} onUpdated={handleAfterSave} />
        )}

        {tab === 'breaking' && (
          <BreakingManager initial={portal.breaking} onUpdated={handleAfterSave} />
        )}

        {tab === 'navigation' && (
          <NavigationManager initial={portal.navigation} onUpdated={handleAfterSave} />
        )}

        {tab === 'ads' && <AdsManager initial={portal.ads} onUpdated={handleAfterSave} />}

        {tab === 'settings' && (
          <SettingsManager initial={portal.settings} onUpdated={handleAfterSave} />
        )}

        {tab === 'deploy' && <DeploymentExportTab />}
      </main>
    </div>
  );
}
