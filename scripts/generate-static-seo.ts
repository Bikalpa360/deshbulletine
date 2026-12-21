import fs from 'fs';
import path from 'path';
import type { Article, Category, SiteSettings } from '../src/types/cms.ts';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'content');
const DIST_DIR = path.join(ROOT, 'dist');

function readJson<T>(fileName: string): T {
  const fullPath = path.join(CONTENT_DIR, fileName);
  return JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as T;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function absoluteUrl(baseUrl: string, assetPath?: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  if (!assetPath) return `${cleanBase}/src/assets/images/hero_padma_bridge_dhaka_1797818413799.jpg`;
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  return `${cleanBase}/${assetPath.replace(/^\/+/, '')}`;
}

function replaceMetaTag(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) return html.replace(pattern, replacement);
  return html.replace('</head>', `  ${replacement}\n  </head>`);
}

function run() {
  if (!fs.existsSync(DIST_DIR)) {
    console.warn('dist directory not found — run vite build first.');
    return;
  }

  const unwrapArray = <T,>(raw: unknown, key: string): T[] => {
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>)[key])) {
      return (raw as Record<string, unknown>)[key] as T[];
    }
    return [];
  };

  const settings = readJson<SiteSettings>('settings.json');
  const categories = unwrapArray<Category>(readJson<unknown>('categories.json'), 'categories');
  const articles = unwrapArray<Article>(readJson<unknown>('articles.json'), 'articles');
  const published = articles
    .filter((a) => a.status === 'published')
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const baseUrl = (process.env.APP_URL || settings.siteUrl || 'https://deshbulletinebd.blogspot.com').replace(
    /\/+$/,
    ''
  );
  const nowIso = new Date().toISOString();

  // 1. sitemap.xml
  const staticRoutes = [
    '/',
    '/about',
    '/contact',
    '/privacy-policy',
    '/terms',
    '/disclaimer',
    '/editorial-policy',
    '/advertisement-policy',
  ];
  const urlEntries = [
    ...staticRoutes.map((route) => ({
      loc: `${baseUrl}${route}`,
      lastmod: nowIso,
      changefreq: route === '/' ? 'hourly' : 'monthly',
      priority: route === '/' ? '1.0' : '0.5',
    })),
    ...categories
      .filter((c) => c.enabled)
      .map((c) => ({
        loc: `${baseUrl}/category/${encodeURIComponent(c.slug)}`,
        lastmod: nowIso,
        changefreq: 'daily',
        priority: '0.8',
      })),
    ...published.map((a) => ({
      loc: `${baseUrl}/news/${encodeURIComponent(a.slug)}`,
      lastmod: a.updatedAt || a.publishedAt,
      changefreq: 'weekly',
      priority: '0.9',
    })),
  ];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');

  // 2. robots.txt
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: ${baseUrl}/sitemap.xml
`;
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf-8');

  // 3. rss.xml
  const rssItems = published
    .slice(0, 30)
    .map((a) => {
      const link = `${baseUrl}/news/${encodeURIComponent(a.slug)}`;
      return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(a.excerpt)}</description>
      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
      <author>${escapeXml(a.reporter)}</author>
    </item>`;
    })
    .join('\n');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(settings.siteName)} – ${escapeXml(settings.englishName)}</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(settings.description)}</description>
    <language>bn-BD</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(baseUrl)}/rss.xml" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'rss.xml'), rssXml, 'utf-8');

  // 4. Static HTML pages with per-article OpenGraph, Twitter Card & NewsArticle JSON-LD
  const baseHtmlPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(baseHtmlPath)) return;
  const baseHtml = fs.readFileSync(baseHtmlPath, 'utf-8');

  // Inject optional Google Search Console verification tag in base index.html
  let homeHtml = baseHtml;
  if (settings.seo.googleSiteVerification) {
    homeHtml = replaceMetaTag(
      homeHtml,
      /<meta\s+name="google-site-verification"[^>]*>/i,
      `<meta name="google-site-verification" content="${escapeHtml(settings.seo.googleSiteVerification)}" />`
    );
    fs.writeFileSync(baseHtmlPath, homeHtml, 'utf-8');
  }

  for (const article of published) {
    const safeSlug = article.slug.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeSlug) continue;
    const canonical = `${baseUrl}/news/${safeSlug}`;
    const ogImage = absoluteUrl(baseUrl, article.featuredImage || settings.seo.defaultOgImage);
    const rawTitle = article.metaTitle || article.title;
    const title = rawTitle.includes(settings.siteName) ? rawTitle : `${rawTitle} | ${settings.siteName}`;
    const description = article.metaDescription || article.excerpt || settings.seo.metaDescription;
    const category = categories.find((c) => c.slug === article.categorySlug);

    const jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description,
      image: [ogImage],
      datePublished: article.publishedAt,
      dateModified: article.updatedAt || article.publishedAt,
      mainEntityOfPage: canonical,
      author: [{ '@type': 'Person', name: article.reporter }],
      publisher: {
        '@type': 'NewsMediaOrganization',
        name: settings.siteName,
        alternateName: settings.englishName,
        logo: { '@type': 'ImageObject', url: absoluteUrl(baseUrl, settings.faviconUrl) },
      },
    }).replace(/</g, '\\u003c');

    const breadcrumbLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'প্রচ্ছদ', item: baseUrl },
        ...(category
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: category.name,
                item: `${baseUrl}/category/${category.slug}`,
              },
            ]
          : []),
        {
          '@type': 'ListItem',
          position: category ? 3 : 2,
          name: article.title,
          item: canonical,
        },
      ],
    }).replace(/</g, '\\u003c');

    let pageHtml = homeHtml;
    pageHtml = pageHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+name="description"[^>]*>/i,
      `<meta name="description" content="${escapeHtml(description)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+property="og:title"[^>]*>/i,
      `<meta property="og:title" content="${escapeHtml(article.title)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+property="og:description"[^>]*>/i,
      `<meta property="og:description" content="${escapeHtml(description)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+property="og:type"[^>]*>/i,
      `<meta property="og:type" content="article" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+property="og:url"[^>]*>/i,
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+property="og:image"[^>]*>/i,
      `<meta property="og:image" content="${escapeHtml(ogImage)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+name="twitter:title"[^>]*>/i,
      `<meta name="twitter:title" content="${escapeHtml(article.title)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+name="twitter:description"[^>]*>/i,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+name="twitter:image"[^>]*>/i,
      `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<link\s+rel="canonical"[^>]*>/i,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`
    );
    pageHtml = pageHtml.replace(
      '</head>',
      `  <script type="application/ld+json">${jsonLd}</script>\n  <script type="application/ld+json">${breadcrumbLd}</script>\n  </head>`
    );

    const outDir = path.join(DIST_DIR, 'news', safeSlug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), pageHtml, 'utf-8');
  }

  for (const cat of categories.filter((c) => c.enabled)) {
    const safeSlug = cat.slug.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeSlug) continue;
    const canonical = `${baseUrl}/category/${safeSlug}`;
    const title = `${cat.name} – ${settings.siteName} | ${cat.englishName}`;
    let pageHtml = homeHtml;
    pageHtml = pageHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+name="description"[^>]*>/i,
      `<meta name="description" content="${escapeHtml(cat.description)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+property="og:title"[^>]*>/i,
      `<meta property="og:title" content="${escapeHtml(title)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<meta\s+property="og:url"[^>]*>/i,
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`
    );
    pageHtml = replaceMetaTag(
      pageHtml,
      /<link\s+rel="canonical"[^>]*>/i,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`
    );

    const outDir = path.join(DIST_DIR, 'category', safeSlug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), pageHtml, 'utf-8');
  }

  console.log(
    `Generated SEO artifacts: sitemap.xml (${urlEntries.length} URLs), robots.txt, rss.xml, ${published.length} article OG pages, ${categories.filter((c) => c.enabled).length} category pages.`
  );
}

run();
