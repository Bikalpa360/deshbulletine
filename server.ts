import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import JSZip from 'jszip';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import type {
  AdsConfig,
  Article,
  BreakingConfig,
  Category,
  NavItem,
  SiteSettings,
} from './src/types/cms.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'content');
const UPLOAD_DIR = path.join(ROOT, 'public', 'uploads');
const DIST_DIR = path.join(ROOT, 'dist');
const AUTH_FILE = path.join(CONTENT_DIR, '.admin-auth.json');

fs.mkdirSync(CONTENT_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Session signing secret: uses env var when supplied, otherwise secure random in-memory key.
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const revokedTokens = new Set<string>();

interface StoredAuth {
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

function readJsonFile<T>(fileName: string): T {
  const target = path.resolve(CONTENT_DIR, fileName);
  if (!target.startsWith(CONTENT_DIR + path.sep)) {
    throw new Error('Invalid content path');
  }
  return JSON.parse(fs.readFileSync(target, 'utf-8')) as T;
}

function writeJsonFile(fileName: string, data: unknown): void {
  const target = path.resolve(CONTENT_DIR, fileName);
  if (!target.startsWith(CONTENT_DIR + path.sep)) {
    throw new Error('Invalid content path');
  }
  const tmpPath = `${target}.tmp-${crypto.randomBytes(6).toString('hex')}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  fs.renameSync(tmpPath, target);
}

function readListFile<T>(fileName: string, key: string): T[] {
  const raw = readJsonFile<unknown>(fileName);
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>)[key])) {
    return (raw as Record<string, unknown>)[key] as T[];
  }
  return [];
}

function writeListFile<T>(fileName: string, key: string, items: T[]): string {
  const payload = { [key]: items };
  writeJsonFile(fileName, payload);
  return JSON.stringify(payload, null, 2) + '\n';
}

function getEnvAdminCreds(): { email: string; password: string } | null {
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!password) return null;
  const email = (process.env.ADMIN_EMAIL?.trim() || 'admin@deshbulletin.local').toLowerCase();
  return { email, password };
}

function getStoredAuth(): StoredAuth | null {
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8')) as StoredAuth;
    if (raw.email && raw.salt && raw.hash) return raw;
    return null;
  } catch {
    return null;
  }
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(email: string): string {
  const jti = crypto.randomBytes(12).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ email, exp, jti })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { email: string; jti: string } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!timingSafeMatch(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      email: string;
      exp: number;
      jti: string;
    };
    if (!decoded.exp || Date.now() > decoded.exp) return null;
    return { email: decoded.email, jti: decoded.jti };
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const session = verifyToken(token);
  if (!session) {
    res.status(401).json({ error: 'অনুমোদিত নয়। অনুগ্রহ করে পুনরায় লগইন করুন।' });
    return;
  }
  (req as Request & { adminEmail?: string }).adminEmail = session.email;
  next();
}

function isSafeImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/') || url.startsWith('/uploads/') || url.startsWith('/')) {
    return !url.includes('..');
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// Optional GitHub API commit sync when credentials are supplied via environment variables
function getGitConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const owner = process.env.GITHUB_OWNER?.trim();
  const repo = process.env.GITHUB_REPO?.trim();
  const branch = process.env.GITHUB_BRANCH?.trim() || 'main';
  return {
    configured: Boolean(token && owner && repo),
    token,
    owner,
    repo,
    branch,
  };
}

async function syncFileToGitHub(relativePath: string, contentText: string, message: string): Promise<boolean> {
  const cfg = getGitConfig();
  if (!cfg.configured || !cfg.token || !cfg.owner || !cfg.repo) return false;
  try {
    const apiBase = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${relativePath}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'DeshBulletin-CMS',
      'Content-Type': 'application/json',
    };
    let sha: string | undefined;
    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(cfg.branch)}`, { headers });
    if (getRes.ok) {
      const existing = (await getRes.json()) as { sha?: string };
      sha = existing.sha;
    }
    const putRes = await fetch(apiBase, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message,
        branch: cfg.branch,
        content: Buffer.from(contentText, 'utf-8').toString('base64'),
        ...(sha ? { sha } : {}),
      }),
    });
    return putRes.ok;
  } catch {
    return false;
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function isSlugSafe(slug: string): boolean {
  return /^[a-zA-Z0-9_-]{2,140}$/.test(slug);
}

// Validation schemas
const articleImageSchema = z.object({
  url: z.string().max(500).refine(isSafeImageUrl, 'Invalid image URL'),
  caption: z.string().max(300).default(''),
  alt: z.string().max(250).optional(),
});

const articleSchema = z.object({
  id: z.string().min(1).max(80).optional(),
  slug: z.string().min(2).max(140).refine(isSlugSafe, 'Slug must use letters, numbers, - or _'),
  title: z.string().min(3).max(260),
  subtitle: z.string().max(360).optional().default(''),
  excerpt: z.string().min(3).max(600),
  content: z.string().min(3).max(40000),
  categorySlug: z.string().min(1).max(80),
  subcategorySlug: z.string().max(80).optional().default(''),
  tags: z.array(z.string().max(60)).max(20).optional().default([]),
  reporter: z.string().min(1).max(120),
  reporterRole: z.string().max(120).optional().default(''),
  reporterLocation: z.string().max(120).optional().default(''),
  featuredImage: z.string().max(500).refine(isSafeImageUrl, 'Invalid image URL').optional().default(''),
  featuredImageCaption: z.string().max(350).optional().default(''),
  featuredImageAlt: z.string().max(250).optional().default(''),
  gallery: z.array(articleImageSchema).max(16).optional().default([]),
  status: z.enum(['published', 'draft', 'scheduled', 'unpublished']),
  publishedAt: z.string().min(4).max(80).optional(),
  updatedAt: z.string().min(4).max(80).optional(),
  scheduledAt: z.string().max(80).optional().default(''),
  isFeatured: z.boolean().optional().default(false),
  isEditorsChoice: z.boolean().optional().default(false),
  isPopular: z.boolean().optional().default(false),
  isBreaking: z.boolean().optional().default(false),
  isVideo: z.boolean().optional().default(false),
  videoDuration: z.string().max(30).optional().default(''),
  videoUrl: z.string().max(500).optional().default(''),
  views: z.number().int().min(0).max(50000000).optional().default(0),
  metaTitle: z.string().max(200).optional().default(''),
  metaDescription: z.string().max(400).optional().default(''),
});

const categorySchema = z.object({
  slug: z.string().min(1).max(80).refine(isSlugSafe, 'Invalid category slug'),
  name: z.string().min(1).max(80),
  englishName: z.string().min(1).max(80),
  description: z.string().max(400),
  order: z.number().int().min(0).max(999),
  enabled: z.boolean(),
  image: z.string().max(500).refine(isSafeImageUrl, 'Invalid image URL').optional(),
  parentSlug: z.string().max(80).optional(),
});

const navItemSchema: z.ZodType<NavItem> = z.lazy(() =>
  z.object({
    id: z.string().min(1).max(80),
    label: z.string().min(1).max(80),
    slug: z.string().min(1).max(200),
    type: z.enum(['home', 'category', 'page', 'external']),
    enabled: z.boolean(),
    order: z.number().int().min(0).max(999),
    children: z.array(navItemSchema).optional(),
  })
);

const breakingSchema = z.object({
  enabled: z.boolean(),
  label: z.string().min(1).max(60),
  speedSeconds: z.number().int().min(10).max(120),
  items: z.array(
    z.object({
      id: z.string().min(1).max(80),
      text: z.string().min(2).max(260),
      articleSlug: z.string().max(140).optional(),
      priority: z.enum(['high', 'normal']),
      enabled: z.boolean(),
      createdAt: z.string().max(80),
    })
  ),
});

const adSlotSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  location: z.enum([
    'below-nav',
    'homepage-top',
    'between-sections',
    'sidebar',
    'in-article',
    'below-article',
    'footer',
  ]),
  enabled: z.boolean(),
  desktopEnabled: z.boolean(),
  mobileEnabled: z.boolean(),
  code: z.string().max(8000),
  width: z.number().int().min(50).max(1600),
  height: z.number().int().min(30).max(1000),
  note: z.string().max(300).optional(),
});

const adsSchema = z.object({
  globalEnabled: z.boolean(),
  popunderEnabled: z.boolean(),
  popunderCode: z.string().max(8000),
  socialBarEnabled: z.boolean(),
  socialBarCode: z.string().max(8000),
  banners: z.array(adSlotSchema).max(20),
});

const settingsSchema = z.object({
  siteName: z.string().min(1).max(120),
  englishName: z.string().min(1).max(120),
  tagline: z.string().max(240),
  description: z.string().max(600),
  siteUrl: z.string().max(300),
  logoText: z.string().max(120),
  faviconUrl: z.string().max(300),
  editorName: z.string().max(120),
  publisherName: z.string().max(160),
  address: z.string().max(300),
  phone: z.string().max(60),
  email: z.string().max(120),
  copyrightText: z.string().max(240),
  showEnglishDate: z.boolean(),
  defaultTheme: z.enum(['light', 'dark']),
  primaryColor: z.string().max(30),
  accentColor: z.string().max(30),
  social: z.object({
    facebook: z.string().max(300),
    youtube: z.string().max(300),
    x: z.string().max(300),
    instagram: z.string().max(300),
    whatsapp: z.string().max(300),
  }),
  seo: z.object({
    metaTitle: z.string().max(240),
    metaDescription: z.string().max(400),
    googleSiteVerification: z.string().max(200),
    googleAnalyticsId: z.string().max(80),
    defaultOgImage: z.string().max(400),
  }),
  header: z.object({
    sticky: z.boolean(),
    showSearch: z.boolean(),
    showThemeToggle: z.boolean(),
    showAdminLink: z.boolean(),
  }),
  footer: z.object({
    aboutSummary: z.string().max(600),
    editorialNote: z.string().max(400),
  }),
  homepageSections: z.object({
    breakingNews: z.boolean(),
    featuredLead: z.boolean(),
    latestNews: z.boolean(),
    national: z.boolean(),
    politics: z.boolean(),
    international: z.boolean(),
    economy: z.boolean(),
    sports: z.boolean(),
    entertainment: z.boolean(),
    technology: z.boolean(),
    health: z.boolean(),
    education: z.boolean(),
    editorsChoice: z.boolean(),
    videoNews: z.boolean(),
    mostRead: z.boolean(),
    showSidebar: z.boolean(),
  }),
});

// Helper to recursively collect project files for the downloadable Netlify ZIP archive
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.cache', '.aistudio']);
const SKIP_FILES = new Set(['.env', '.env.local', '.admin-auth.json', 'package-lock.json']);

function addDirToZip(zip: JSZip, dirPath: string, zipPrefix = '') {
  if (!fs.existsSync(dirPath)) return;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name) || SKIP_FILES.has(entry.name)) continue;
    const fullPath = path.join(dirPath, entry.name);
    const relPath = zipPrefix ? `${zipPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      addDirToZip(zip, fullPath, relPath);
    } else if (entry.isFile()) {
      const stat = fs.statSync(fullPath);
      if (stat.size > 15 * 1024 * 1024) continue;
      zip.file(relPath, fs.readFileSync(fullPath));
    }
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  // Clean security headers (omitting X-Frame-Options for AI Studio iframe preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Expose uploaded media safely
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '1d' }));

  // ---------- AUTH ROUTES ----------
  app.get('/api/auth/status', (req, res) => {
    const envCreds = getEnvAdminCreds();
    const stored = getStoredAuth();
    const needsSetup = !envCreds && !stored;
    const session = verifyToken(extractBearer(req));
    res.json({
      needsSetup,
      authenticated: Boolean(session),
      email: session?.email || null,
      authSource: envCreds ? 'env' : stored ? 'claimed' : 'none',
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    if (getEnvAdminCreds() || getStoredAuth()) {
      res.status(409).json({ error: 'অ্যাডমিন অ্যাকাউন্ট ইতিমধ্যে সেটআপ করা হয়েছে।' });
      return;
    }
    const schema = z.object({
      email: z.string().email().max(120),
      password: z.string().min(8).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'সঠিক ইমেইল এবং অন্তত ৮ অক্ষরের পাসওয়ার্ড দিন।' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(parsed.data.password, salt);
    const email = parsed.data.email.trim().toLowerCase();
    const authData: StoredAuth = {
      email,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    fs.writeFileSync(AUTH_FILE, JSON.stringify(authData, null, 2), { mode: 0o600 });
    const token = signToken(email);
    res.status(201).json({ token, email });
  });

  app.post('/api/auth/login', (req, res) => {
    const schema = z.object({
      email: z.string().min(1).max(120),
      password: z.string().min(1).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ইমেইল ও পাসওয়ার্ড দিন।' });
      return;
    }
    const inputEmail = parsed.data.email.trim().toLowerCase();
    const inputPassword = parsed.data.password;

    const envCreds = getEnvAdminCreds();
    if (envCreds) {
      const emailOk = timingSafeMatch(inputEmail, envCreds.email);
      const passOk = timingSafeMatch(inputPassword, envCreds.password);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
        return;
      }
      const token = signToken(envCreds.email);
      res.json({ token, email: envCreds.email });
      return;
    }

    const stored = getStoredAuth();
    if (!stored) {
      res.status(403).json({ error: 'প্রথমে অ্যাডমিন অ্যাকাউন্ট সেটআপ করুন।' });
      return;
    }
    const computed = hashPassword(inputPassword, stored.salt);
    const emailOk = timingSafeMatch(inputEmail, stored.email.toLowerCase());
    const passOk = timingSafeMatch(computed, stored.hash);
    if (!emailOk || !passOk) {
      res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
      return;
    }
    const token = signToken(stored.email);
    res.json({ token, email: stored.email });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearer(req);
    if (token) revokedTokens.add(token);
    res.json({ ok: true });
  });

  // ---------- PUBLIC PORTAL APIs ----------
  app.get('/api/portal', (_req, res) => {
    try {
      const settings = readJsonFile<SiteSettings>('settings.json');
      const navigation = readListFile<NavItem>('navigation.json', 'navigation');
      const categories = readListFile<Category>('categories.json', 'categories');
      const breaking = readJsonFile<BreakingConfig>('breaking.json');
      const ads = readJsonFile<AdsConfig>('ads.json');
      const allArticles = readListFile<Article>('articles.json', 'articles');
      const published = allArticles
        .filter((a) => a.status === 'published')
        .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

      res.json({
        settings,
        navigation,
        categories: categories.filter((c) => c.enabled).sort((a, b) => a.order - b.order),
        breaking,
        ads,
        articles: published,
        gitSyncConfigured: getGitConfig().configured,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load portal content' });
    }
  });

  app.get('/api/articles/:slug', (req, res) => {
    const slug = String(req.params.slug || '');
    if (!isSlugSafe(slug)) {
      res.status(400).json({ error: 'Invalid article slug' });
      return;
    }
    const allArticles = readListFile<Article>('articles.json', 'articles');
    const article = allArticles.find((a) => a.slug === slug && a.status === 'published');
    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    // Increment view count softly in memory/disk
    article.views = (article.views || 0) + 1;
    writeListFile('articles.json', 'articles', allArticles);
    res.json(article);
  });

  app.post('/api/contact', (req, res) => {
    const schema = z.object({
      name: z.string().min(2).max(120),
      email: z.string().email().max(160),
      subject: z.string().min(2).max(180),
      message: z.string().min(10).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'সকল তথ্য সঠিকভাবে পূরণ করুন।' });
      return;
    }
    res.status(200).json({
      ok: true,
      message: 'আপনার বার্তা গ্রহণ করা হয়েছে। আমাদের সম্পাদকীয় টিম শীঘ্রই যোগাযোগ করবে।',
    });
  });

  // Dynamic SEO files
  app.get('/sitemap.xml', (req, res) => {
    const settings = readJsonFile<SiteSettings>('settings.json');
    const categories = readListFile<Category>('categories.json', 'categories');
    const articles = readListFile<Article>('articles.json', 'articles').filter((a) => a.status === 'published');
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}` || settings.siteUrl).replace(
      /\/+$/,
      ''
    );
    const urls = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'hourly' },
      ...categories
        .filter((c) => c.enabled)
        .map((c) => ({
          loc: `${baseUrl}/category/${encodeURIComponent(c.slug)}`,
          priority: '0.8',
          changefreq: 'daily',
        })),
      ...articles.map((a) => ({
        loc: `${baseUrl}/news/${encodeURIComponent(a.slug)}`,
        priority: '0.9',
        changefreq: 'weekly',
        lastmod: a.updatedAt || a.publishedAt,
      })),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url><loc>${escapeXml(u.loc)}</loc>${
      'lastmod' in u && u.lastmod ? `<lastmod>${escapeXml(String(u.lastmod))}</lastmod>` : ''
    }<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/rss.xml', (req, res) => {
    const settings = readJsonFile<SiteSettings>('settings.json');
    const articles = readListFile<Article>('articles.json', 'articles')
      .filter((a) => a.status === 'published')
      .slice(0, 30);
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    const items = articles
      .map(
        (a) =>
          `<item><title>${escapeXml(a.title)}</title><link>${escapeXml(
            `${baseUrl}/news/${encodeURIComponent(a.slug)}`
          )}</link><description>${escapeXml(a.excerpt)}</description><pubDate>${new Date(
            a.publishedAt
          ).toUTCString()}</pubDate></item>`
      )
      .join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(
      settings.siteName
    )}</title><link>${escapeXml(baseUrl)}</link><description>${escapeXml(
      settings.description
    )}</description><language>bn-BD</language>${items}</channel></rss>`;
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.send(xml);
  });

  // Downloadable complete Netlify-ready project ZIP archive (GitHub source)
  app.get('/api/export-zip', async (_req, res) => {
    try {
      const zip = new JSZip();
      addDirToZip(zip, ROOT);
      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="desh-bulletin-netlify-source.zip"');
      res.send(buffer);
    } catch {
      res.status(500).json({ error: 'ZIP ফাইল তৈরি করা যায়নি।' });
    }
  });

  // Downloadable pre-built Netlify Live ZIP (dist/ folder ready for direct Netlify Drop upload)
  app.get('/api/export-netlify-live', async (_req, res) => {
    try {
      if (!fs.existsSync(DIST_DIR) || !fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
        res.status(404).json({
          error: 'লাইভ বিল্ড ফোল্ডার (dist) এখনো তৈরি হয়নি। প্রথমে npm run build চালান।',
        });
        return;
      }
      const zip = new JSZip();
      const addDist = (dir: string, prefix = '') => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            addDist(full, rel);
          } else if (entry.isFile()) {
            zip.file(rel, fs.readFileSync(full));
          }
        }
      };
      addDist(DIST_DIR);
      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="desh-bulletin-netlify-live-dist.zip"');
      res.send(buffer);
    } catch {
      res.status(500).json({ error: 'Netlify লাইভ ZIP তৈরি করা যায়নি।' });
    }
  });

  // Read individual config files safely for the Admin Deployment Inspector
  const INSPECTABLE_FILES = new Set([
    'netlify.toml',
    'public/_redirects',
    'public/admin/config.yml',
    'public/admin/index.html',
    '.env.example',
    'README.md',
  ]);
  app.get('/api/export-file', (req, res) => {
    const file = String(req.query.file || '');
    if (!INSPECTABLE_FILES.has(file)) {
      res.status(400).json({ error: 'Invalid file request' });
      return;
    }
    const target = path.resolve(ROOT, file);
    if (!target.startsWith(ROOT + path.sep) || !fs.existsSync(target)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.json({ file, content: fs.readFileSync(target, 'utf-8') });
  });

  // ---------- PROTECTED ADMIN APIs ----------
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const articles = readListFile<Article>('articles.json', 'articles');
    const categories = readListFile<Category>('categories.json', 'categories');
    const breaking = readJsonFile<BreakingConfig>('breaking.json');
    const git = getGitConfig();
    res.json({
      totalPublished: articles.filter((a) => a.status === 'published').length,
      totalDraft: articles.filter((a) => a.status === 'draft').length,
      totalScheduled: articles.filter((a) => a.status === 'scheduled').length,
      totalUnpublished: articles.filter((a) => a.status === 'unpublished').length,
      totalCategories: categories.length,
      totalBreaking: breaking.items.filter((i) => i.enabled).length,
      totalViews: articles.reduce((sum, a) => sum + (a.views || 0), 0),
      recentArticles: [...articles]
        .sort((a, b) => new Date(b.updatedAt || b.publishedAt).getTime() - new Date(a.updatedAt || a.publishedAt).getTime())
        .slice(0, 6),
      gitSync: {
        configured: git.configured,
        repo: git.configured ? `${git.owner}/${git.repo}` : undefined,
        branch: git.configured ? git.branch : undefined,
      },
    });
  });

  app.get('/api/admin/articles', requireAdmin, (_req, res) => {
    const articles = readListFile<Article>('articles.json', 'articles').sort(
      (a, b) => new Date(b.updatedAt || b.publishedAt).getTime() - new Date(a.updatedAt || a.publishedAt).getTime()
    );
    res.json(articles);
  });

  app.post('/api/admin/articles', requireAdmin, async (req, res) => {
    const parsed = articleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'সংবাদের তথ্য যাচাই করতে ব্যর্থ হয়েছে।', details: parsed.error.flatten() });
      return;
    }
    const articles = readListFile<Article>('articles.json', 'articles');
    if (articles.some((a) => a.slug === parsed.data.slug)) {
      res.status(409).json({ error: 'এই স্লাগ (URL)-এর সংবাদ ইতিমধ্যে রয়েছে। ভিন্ন স্লাগ ব্যবহার করুন।' });
      return;
    }
    const now = new Date().toISOString();
    const newArticle: Article = {
      ...parsed.data,
      id: parsed.data.id || `art-${crypto.randomBytes(4).toString('hex')}`,
      publishedAt: parsed.data.publishedAt || now,
      updatedAt: now,
      views: parsed.data.views || 0,
      tags: parsed.data.tags || [],
      gallery: parsed.data.gallery || [],
      isFeatured: Boolean(parsed.data.isFeatured),
      isEditorsChoice: Boolean(parsed.data.isEditorsChoice),
      isPopular: Boolean(parsed.data.isPopular),
      isBreaking: Boolean(parsed.data.isBreaking),
    };
    articles.unshift(newArticle);
    const serialized = writeListFile('articles.json', 'articles', articles);
    const synced = await syncFileToGitHub(
      'content/articles.json',
      serialized,
      `content: add article ${newArticle.slug}`
    );
    res.status(201).json({ article: newArticle, gitSynced: synced });
  });

  app.put('/api/admin/articles/:id', requireAdmin, async (req, res) => {
    const id = String(req.params.id || '');
    const parsed = articleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'সংবাদের তথ্য যাচাই করতে ব্যর্থ হয়েছে।', details: parsed.error.flatten() });
      return;
    }
    const articles = readListFile<Article>('articles.json', 'articles');
    const idx = articles.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'সংবাদটি খুঁজে পাওয়া যায়নি।' });
      return;
    }
    if (articles.some((a) => a.slug === parsed.data.slug && a.id !== id)) {
      res.status(409).json({ error: 'অন্য একটি সংবাদে একই স্লাগ (URL) ব্যবহৃত হয়েছে।' });
      return;
    }
    const updated: Article = {
      ...articles[idx],
      ...parsed.data,
      id,
      updatedAt: new Date().toISOString(),
    };
    articles[idx] = updated;
    const serialized = writeListFile('articles.json', 'articles', articles);
    const synced = await syncFileToGitHub(
      'content/articles.json',
      serialized,
      `content: update article ${updated.slug}`
    );
    res.json({ article: updated, gitSynced: synced });
  });

  app.delete('/api/admin/articles/:id', requireAdmin, async (req, res) => {
    const id = String(req.params.id || '');
    const articles = readListFile<Article>('articles.json', 'articles');
    const target = articles.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({ error: 'সংবাদটি খুঁজে পাওয়া যায়নি।' });
      return;
    }
    const next = articles.filter((a) => a.id !== id);
    const serialized = writeListFile('articles.json', 'articles', next);
    const synced = await syncFileToGitHub(
      'content/articles.json',
      serialized,
      `content: delete article ${target.slug}`
    );
    res.json({ ok: true, gitSynced: synced });
  });

  app.put('/api/admin/categories', requireAdmin, async (req, res) => {
    const parsed = z.array(categorySchema).min(1).max(60).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'বিভাগের তথ্য সঠিক নয়।' });
      return;
    }
    const serialized = writeListFile('categories.json', 'categories', parsed.data);
    const synced = await syncFileToGitHub(
      'content/categories.json',
      serialized,
      'content: update categories'
    );
    res.json({ categories: parsed.data, gitSynced: synced });
  });

  app.put('/api/admin/navigation', requireAdmin, async (req, res) => {
    const parsed = z.array(navItemSchema).min(1).max(40).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'মেনু তথ্য সঠিক নয়।' });
      return;
    }
    const serialized = writeListFile('navigation.json', 'navigation', parsed.data);
    const synced = await syncFileToGitHub(
      'content/navigation.json',
      serialized,
      'content: update navigation menu'
    );
    res.json({ navigation: parsed.data, gitSynced: synced });
  });

  app.put('/api/admin/breaking', requireAdmin, async (req, res) => {
    const parsed = breakingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'জরুরি সংবাদের তথ্য সঠিক নয়।' });
      return;
    }
    writeJsonFile('breaking.json', parsed.data);
    const synced = await syncFileToGitHub(
      'content/breaking.json',
      JSON.stringify(parsed.data, null, 2) + '\n',
      'content: update breaking news'
    );
    res.json({ breaking: parsed.data, gitSynced: synced });
  });

  app.put('/api/admin/ads', requireAdmin, async (req, res) => {
    const parsed = adsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'বিজ্ঞাপনের তথ্য সঠিক নয়।' });
      return;
    }
    writeJsonFile('ads.json', parsed.data);
    const synced = await syncFileToGitHub(
      'content/ads.json',
      JSON.stringify(parsed.data, null, 2) + '\n',
      'content: update ads configuration'
    );
    res.json({ ads: parsed.data, gitSynced: synced });
  });

  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'সেটিংস তথ্য সঠিক নয়।' });
      return;
    }
    writeJsonFile('settings.json', parsed.data);
    const synced = await syncFileToGitHub(
      'content/settings.json',
      JSON.stringify(parsed.data, null, 2) + '\n',
      'content: update site settings'
    );
    res.json({ settings: parsed.data, gitSynced: synced });
  });

  // Safe image upload (allowlisted MIME + magic bytes + UUID filename + path boundary check)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const schema = z.object({
      dataUrl: z.string().min(20).max(7 * 1024 * 1024),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ছবির ডেটা গ্রহণযোগ্য নয়।' });
      return;
    }
    const match = parsed.data.dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করা যাবে।' });
      return;
    }
    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'ছবির আকার সর্বোচ্চ ৪ মেগাবাইট হতে পারবে।' });
      return;
    }

    // Verify magic bytes match MIME type
    const isJpeg = mime === 'image/jpeg' && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      mime === 'image/png' &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    const isWebp =
      mime === 'image/webp' &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      res.status(400).json({ error: 'ছবির ফরম্যাট যাচাই করা যায়নি।' });
      return;
    }

    const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp';
    const fileName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const target = path.resolve(UPLOAD_DIR, fileName);
    if (!target.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination' });
      return;
    }
    fs.writeFileSync(target, buffer);
    res.status(201).json({ url: `/uploads/${fileName}` });
  });

  // ---------- VITE MIDDLEWARE / PRODUCTION STATIC ----------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      // Serve pre-generated OG HTML page if available
      const slugMatch = req.path.match(/^\/news\/([a-zA-Z0-9_-]+)\/?$/);
      if (slugMatch) {
        const ogPath = path.resolve(DIST_DIR, 'news', slugMatch[1], 'index.html');
        if (ogPath.startsWith(DIST_DIR + path.sep) && fs.existsSync(ogPath)) {
          res.sendFile(ogPath);
          return;
        }
      }
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`দেশ বুলেটিন (Desh Bulletin) server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
