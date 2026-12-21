import { useEffect, useState } from 'react';
import type { PortalData } from './types/cms.ts';
import { fetchPortalData } from './lib/api.ts';
import { applyDefaultSeo } from './lib/seo.ts';
import { Header } from './components/Header.tsx';
import { BreakingTicker } from './components/BreakingTicker.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ArticlePage } from './pages/ArticlePage.tsx';
import { ArchivePage } from './pages/ArchivePage.tsx';
import { StaticInfoPage, type StaticPageKey } from './pages/StaticInfoPage.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';

function getCurrentLocation() {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

export default function App() {
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [location, setLocation] = useState(getCurrentLocation);
  const [isDark, setIsDark] = useState(false);

  const loadPortal = async () => {
    const data = await fetchPortalData();
    setPortal(data);
    return data;
  };

  useEffect(() => {
    loadPortal().then((data) => {
      const saved = window.localStorage.getItem('desh-bulletin-theme');
      const preferDark = saved ? saved === 'dark' : data.settings.defaultTheme === 'dark';
      setIsDark(preferDark);
      document.documentElement.classList.toggle('dark', preferDark);
    });
  }, []);

  useEffect(() => {
    const onPopState = () => setLocation(getCurrentLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (portal && (location.pathname === '/' || location.pathname === '')) {
      applyDefaultSeo(portal.settings);
    }
  }, [portal, location.pathname]);

  const navigate = (path: string) => {
    if (path === `${location.pathname}${location.search}`) return;
    window.history.pushState({}, '', path);
    setLocation(getCurrentLocation());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      window.localStorage.setItem('desh-bulletin-theme', next ? 'dark' : 'light');
      return next;
    });
  };

  if (!portal) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 font-serif">
        দেশ বুলেটিন লোড হচ্ছে...
      </div>
    );
  }

  const pathname = location.pathname.replace(/\/+$/, '') || '/';

  // Admin CMS route uses its own clean console layout
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <AdminDashboard
        portal={portal}
        onRefreshPortal={async () => {
          await loadPortal();
        }}
        onNavigate={navigate}
      />
    );
  }

  const renderMainContent = () => {
    if (pathname === '/') {
      return <HomePage data={portal} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/news/')) {
      const slug = decodeURIComponent(pathname.slice('/news/'.length));
      return <ArticlePage slug={slug} data={portal} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/category/')) {
      const slug = decodeURIComponent(pathname.slice('/category/'.length));
      return <ArchivePage mode="category" value={slug} data={portal} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/author/')) {
      const name = decodeURIComponent(pathname.slice('/author/'.length));
      return <ArchivePage mode="author" value={name} data={portal} onNavigate={navigate} />;
    }
    if (pathname === '/search') {
      const params = new URLSearchParams(location.search);
      const q = params.get('q') || '';
      return <ArchivePage mode="search" value={q} data={portal} onNavigate={navigate} />;
    }
    const staticPages: StaticPageKey[] = [
      'about',
      'contact',
      'privacy-policy',
      'terms',
      'disclaimer',
      'editorial-policy',
      'advertisement-policy',
    ];
    const cleanKey = pathname.slice(1) as StaticPageKey;
    if (staticPages.includes(cleanKey)) {
      return <StaticInfoPage page={cleanKey} settings={portal.settings} onNavigate={navigate} />;
    }
    return <StaticInfoPage page="not-found" settings={portal.settings} onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        settings={portal.settings}
        navigation={portal.navigation}
        currentPath={pathname}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
      />
      {portal.settings.homepageSections.breakingNews && pathname === '/' && (
        <BreakingTicker
          breaking={portal.breaking}
          onSelectArticle={(slug) => navigate(`/news/${slug}`)}
        />
      )}
      <div className="flex-1">{renderMainContent()}</div>
      <Footer settings={portal.settings} categories={portal.categories} onNavigate={navigate} />
    </div>
  );
}
