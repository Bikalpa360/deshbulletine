import type { Article, Category, SiteSettings } from '../types/cms.ts';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setJsonLd(id: string, payload: Record<string, unknown>) {
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export function applyDefaultSeo(settings: SiteSettings) {
  const title = settings.seo.metaTitle || `${settings.siteName} – ${settings.tagline}`;
  const description = settings.seo.metaDescription || settings.description;
  const canonical = window.location.origin + window.location.pathname;
  const ogImage = settings.seo.defaultOgImage?.startsWith('http')
    ? settings.seo.defaultOgImage
    : `${window.location.origin}${settings.seo.defaultOgImage || ''}`;

  document.title = title;
  setMeta('name', 'description', description);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', canonical);
  setMeta('property', 'og:image', ogImage);
  setMeta('property', 'og:site_name', settings.siteName);
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:image', ogImage);
  setCanonical(canonical);

  setJsonLd('ld-news-org', {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: settings.siteName,
    alternateName: settings.englishName,
    url: settings.siteUrl || window.location.origin,
    slogan: settings.tagline,
    inLanguage: 'bn-BD',
  });
}

export function applyArticleSeo(
  article: Article,
  settings: SiteSettings,
  category?: Category
) {
  const rawTitle = article.metaTitle || article.title;
  const title = rawTitle.includes(settings.siteName) ? rawTitle : `${rawTitle} | ${settings.siteName}`;
  const description = article.metaDescription || article.excerpt;
  const canonical = `${window.location.origin}/news/${article.slug}`;
  const rawImg = article.featuredImage || settings.seo.defaultOgImage;
  const ogImage = rawImg?.startsWith('http') ? rawImg : `${window.location.origin}${rawImg || ''}`;

  document.title = title;
  setMeta('name', 'description', description);
  setMeta('property', 'og:type', 'article');
  setMeta('property', 'og:title', article.title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', canonical);
  setMeta('property', 'og:image', ogImage);
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', article.title);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:image', ogImage);
  setCanonical(canonical);

  setJsonLd('ld-news-article', {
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
    },
  });

  setJsonLd('ld-breadcrumb', {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'প্রচ্ছদ', item: window.location.origin },
      ...(category
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: category.name,
              item: `${window.location.origin}/category/${category.slug}`,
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
  });
}

export function applyCategorySeo(category: Category, settings: SiteSettings) {
  const title = `${category.name} – ${settings.siteName}`;
  const canonical = `${window.location.origin}/category/${category.slug}`;
  document.title = title;
  setMeta('name', 'description', category.description);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', category.description);
  setMeta('property', 'og:url', canonical);
  setCanonical(canonical);
}
