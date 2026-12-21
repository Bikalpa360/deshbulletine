import staticAds from '../../content/ads.json';
import staticArticles from '../../content/articles.json';
import staticBreaking from '../../content/breaking.json';
import staticCategories from '../../content/categories.json';
import staticNavigation from '../../content/navigation.json';
import staticSettings from '../../content/settings.json';
import type {
  AdminOverview,
  AdsConfig,
  Article,
  BreakingConfig,
  Category,
  NavItem,
  PortalData,
  SiteSettings,
} from '../types/cms.ts';

// Keep admin session token strictly in JS memory (never localStorage or sessionStorage).
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

function unwrapArray<T>(raw: unknown, key: string): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>)[key])) {
    return (raw as Record<string, unknown>)[key] as T[];
  }
  return [];
}

function getBundledPortalFallback(): PortalData {
  const articles = unwrapArray<Article>(staticArticles, 'articles')
    .filter((a) => a.status === 'published')
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return {
    settings: staticSettings as SiteSettings,
    navigation: unwrapArray<NavItem>(staticNavigation, 'navigation'),
    categories: unwrapArray<Category>(staticCategories, 'categories')
      .filter((c) => c.enabled)
      .sort((a, b) => a.order - b.order),
    breaking: staticBreaking as BreakingConfig,
    ads: staticAds as AdsConfig,
    articles,
    gitSyncConfigured: false,
  };
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

export async function fetchPortalData(): Promise<PortalData> {
  try {
    return await apiRequest<PortalData>('/api/portal');
  } catch {
    // Graceful static fallback when deployed purely on Netlify static hosting
    return getBundledPortalFallback();
  }
}

export async function trackArticleView(slug: string): Promise<Article | null> {
  try {
    return await apiRequest<Article>(`/api/articles/${encodeURIComponent(slug)}`);
  } catch {
    return null;
  }
}

export async function sendContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; message: string }> {
  return apiRequest('/api/contact', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getAuthStatus(): Promise<{
  needsSetup: boolean;
  authenticated: boolean;
  email: string | null;
  authSource: 'env' | 'claimed' | 'none';
}> {
  return apiRequest('/api/auth/status');
}

export async function setupAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
  const res = await apiRequest<{ token: string; email: string }>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function loginAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
  const res = await apiRequest<{ token: string; email: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  return apiRequest<AdminOverview>('/api/admin/overview');
}

export async function fetchAdminArticles(): Promise<Article[]> {
  return apiRequest<Article[]>('/api/admin/articles');
}

export async function createArticle(payload: Partial<Article>): Promise<{ article: Article; gitSynced: boolean }> {
  return apiRequest('/api/admin/articles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateArticle(
  id: string,
  payload: Partial<Article>
): Promise<{ article: Article; gitSynced: boolean }> {
  return apiRequest(`/api/admin/articles/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteArticle(id: string): Promise<{ ok: boolean; gitSynced: boolean }> {
  return apiRequest(`/api/admin/articles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function saveCategories(categories: Category[]): Promise<{ categories: Category[]; gitSynced: boolean }> {
  return apiRequest('/api/admin/categories', {
    method: 'PUT',
    body: JSON.stringify(categories),
  });
}

export async function saveNavigation(navigation: NavItem[]): Promise<{ navigation: NavItem[]; gitSynced: boolean }> {
  return apiRequest('/api/admin/navigation', {
    method: 'PUT',
    body: JSON.stringify(navigation),
  });
}

export async function saveBreaking(breaking: BreakingConfig): Promise<{ breaking: BreakingConfig; gitSynced: boolean }> {
  return apiRequest('/api/admin/breaking', {
    method: 'PUT',
    body: JSON.stringify(breaking),
  });
}

export async function saveAds(ads: AdsConfig): Promise<{ ads: AdsConfig; gitSynced: boolean }> {
  return apiRequest('/api/admin/ads', {
    method: 'PUT',
    body: JSON.stringify(ads),
  });
}

export async function saveSettings(settings: SiteSettings): Promise<{ settings: SiteSettings; gitSynced: boolean }> {
  return apiRequest('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

export async function uploadImageDataUrl(dataUrl: string): Promise<{ url: string }> {
  return apiRequest('/api/admin/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
}

export async function inspectConfigFile(file: string): Promise<{ file: string; content: string }> {
  return apiRequest(`/api/export-file?file=${encodeURIComponent(file)}`);
}
