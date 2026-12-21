export type ArticleStatus = 'published' | 'draft' | 'scheduled' | 'unpublished';

export interface ArticleImage {
  url: string;
  caption: string;
  alt?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  content: string;
  categorySlug: string;
  subcategorySlug?: string;
  tags: string[];
  reporter: string;
  reporterRole?: string;
  reporterLocation?: string;
  featuredImage: string;
  featuredImageCaption?: string;
  featuredImageAlt?: string;
  gallery: ArticleImage[];
  status: ArticleStatus;
  publishedAt: string;
  updatedAt: string;
  scheduledAt?: string;
  isFeatured: boolean;
  isEditorsChoice: boolean;
  isPopular: boolean;
  isBreaking: boolean;
  isVideo?: boolean;
  videoDuration?: string;
  videoUrl?: string;
  views: number;
  metaTitle?: string;
  metaDescription?: string;
}

export interface Category {
  slug: string;
  name: string;
  englishName: string;
  description: string;
  order: number;
  enabled: boolean;
  image?: string;
  parentSlug?: string;
}

export interface NavItem {
  id: string;
  label: string;
  slug: string;
  type: 'home' | 'category' | 'page' | 'external';
  enabled: boolean;
  order: number;
  children?: NavItem[];
}

export interface BreakingItem {
  id: string;
  text: string;
  articleSlug?: string;
  priority: 'high' | 'normal';
  enabled: boolean;
  createdAt: string;
}

export interface BreakingConfig {
  enabled: boolean;
  label: string;
  speedSeconds: number;
  items: BreakingItem[];
}

export interface AdSlotConfig {
  id: string;
  name: string;
  location:
    | 'below-nav'
    | 'homepage-top'
    | 'between-sections'
    | 'sidebar'
    | 'in-article'
    | 'below-article'
    | 'footer';
  enabled: boolean;
  desktopEnabled: boolean;
  mobileEnabled: boolean;
  code: string;
  width: number;
  height: number;
  note?: string;
}

export interface AdsConfig {
  globalEnabled: boolean;
  popunderEnabled: boolean;
  popunderCode: string;
  socialBarEnabled: boolean;
  socialBarCode: string;
  banners: AdSlotConfig[];
}

export interface HomepageSectionsConfig {
  breakingNews: boolean;
  featuredLead: boolean;
  latestNews: boolean;
  national: boolean;
  politics: boolean;
  international: boolean;
  economy: boolean;
  sports: boolean;
  entertainment: boolean;
  technology: boolean;
  health: boolean;
  education: boolean;
  editorsChoice: boolean;
  videoNews: boolean;
  mostRead: boolean;
  showSidebar: boolean;
}

export interface SiteSettings {
  siteName: string;
  englishName: string;
  tagline: string;
  description: string;
  siteUrl: string;
  logoText: string;
  faviconUrl: string;
  editorName: string;
  publisherName: string;
  address: string;
  phone: string;
  email: string;
  copyrightText: string;
  showEnglishDate: boolean;
  defaultTheme: 'light' | 'dark';
  primaryColor: string;
  accentColor: string;
  social: {
    facebook: string;
    youtube: string;
    x: string;
    instagram: string;
    whatsapp: string;
  };
  seo: {
    metaTitle: string;
    metaDescription: string;
    googleSiteVerification: string;
    googleAnalyticsId: string;
    defaultOgImage: string;
  };
  header: {
    sticky: boolean;
    showSearch: boolean;
    showThemeToggle: boolean;
    showAdminLink: boolean;
  };
  footer: {
    aboutSummary: string;
    editorialNote: string;
  };
  homepageSections: HomepageSectionsConfig;
}

export interface PortalData {
  settings: SiteSettings;
  navigation: NavItem[];
  categories: Category[];
  breaking: BreakingConfig;
  ads: AdsConfig;
  articles: Article[];
  gitSyncConfigured?: boolean;
}

export interface AdminOverview {
  totalPublished: number;
  totalDraft: number;
  totalScheduled: number;
  totalUnpublished: number;
  totalCategories: number;
  totalBreaking: number;
  totalViews: number;
  recentArticles: Article[];
  gitSync: {
    configured: boolean;
    repo?: string;
    branch?: string;
  };
}
