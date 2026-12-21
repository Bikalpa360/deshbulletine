import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bold,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  List,
  Plus,
  Quote,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Article, ArticleStatus, Category } from '../../types/cms.ts';
import { createArticle, updateArticle, uploadImageDataUrl } from '../../lib/api.ts';
import { slugifyEnglish } from '../../lib/bengali.ts';
import { SafeRichText } from '../../components/SafeRichText.tsx';
import { PortalImage } from '../../components/PortalImage.tsx';

interface ArticleEditorProps {
  initial?: Article | null;
  categories: Category[];
  onSaved: (message: string) => void;
  onCancel: () => void;
}

const PRESET_IMAGES = [
  { label: 'পদ্মা সেতু ও নদী', url: '/src/assets/images/hero_padma_bridge_dhaka_1797818413799.jpg' },
  { label: 'ঢাকা মেট্রোরেল', url: '/src/assets/images/national_dhaka_metro_1797818415287.jpg' },
  { label: 'চট্টগ্রাম বন্দর', url: '/src/assets/images/economy_chittagong_port_1797818415886.jpg' },
  { label: 'ক্রিকেট স্টেডিয়াম', url: '/src/assets/images/sports_cricket_match_1797818415094.jpg' },
  { label: 'প্রযুক্তি ও স্টার্টআপ', url: '/src/assets/images/tech_dhaka_innovation_1797818416170.jpg' },
  { label: 'বাংলার ঐতিহ্য', url: '/src/assets/images/culture_bengali_heritage_1797818416346.jpg' },
];

export function ArticleEditor({ initial, categories, onSaved, onCancel }: ArticleEditorProps) {
  const [title, setTitle] = useState(initial?.title || '');
  const [subtitle, setSubtitle] = useState(initial?.subtitle || '');
  const [slug, setSlug] = useState(initial?.slug || '');
  const [excerpt, setExcerpt] = useState(initial?.excerpt || '');
  const [content, setContent] = useState(initial?.content || '');
  const [categorySlug, setCategorySlug] = useState(initial?.categorySlug || 'national');
  const [subcategorySlug, setSubcategorySlug] = useState(initial?.subcategorySlug || '');
  const [tagsText, setTagsText] = useState((initial?.tags || []).join(', '));
  const [reporter, setReporter] = useState(initial?.reporter || 'নিজস্ব প্রতিবেদক');
  const [reporterRole, setReporterRole] = useState(initial?.reporterRole || 'প্রতিবেদক');
  const [reporterLocation, setReporterLocation] = useState(initial?.reporterLocation || 'ঢাকা');
  const [featuredImage, setFeaturedImage] = useState(initial?.featuredImage || '');
  const [featuredImageCaption, setFeaturedImageCaption] = useState(initial?.featuredImageCaption || '');
  const [featuredImageAlt, setFeaturedImageAlt] = useState(initial?.featuredImageAlt || '');
  const [gallery, setGallery] = useState(initial?.gallery || []);
  const [status, setStatus] = useState<ArticleStatus>(initial?.status || 'draft');
  const [scheduledAt, setScheduledAt] = useState(initial?.scheduledAt || '');
  const [isFeatured, setIsFeatured] = useState(Boolean(initial?.isFeatured));
  const [isEditorsChoice, setIsEditorsChoice] = useState(Boolean(initial?.isEditorsChoice));
  const [isPopular, setIsPopular] = useState(Boolean(initial?.isPopular));
  const [isBreaking, setIsBreaking] = useState(Boolean(initial?.isBreaking));
  const [isVideo, setIsVideo] = useState(Boolean(initial?.isVideo));
  const [videoDuration, setVideoDuration] = useState(initial?.videoDuration || '');
  const [metaTitle, setMetaTitle] = useState(initial?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(initial?.metaDescription || '');

  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const insertFormatting = (before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>, target: 'featured' | 'gallery') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
        reader.readAsDataURL(file);
      });
      const res = await uploadImageDataUrl(dataUrl);
      if (target === 'featured') {
        setFeaturedImage(res.url);
      } else {
        setGallery((prev) => [...prev, { url: res.url, caption: '', alt: title }]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent, overrideStatus?: ArticleStatus) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const finalStatus = overrideStatus || status;
    const finalSlug = (slug || slugifyEnglish(title)).replace(/[^a-zA-Z0-9_-]/g, '-');
    const payload: Partial<Article> = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      slug: finalSlug.length >= 2 ? finalSlug : `news-${Date.now()}`,
      excerpt: excerpt.trim(),
      content: content.trim(),
      categorySlug,
      subcategorySlug,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      reporter: reporter.trim(),
      reporterRole: reporterRole.trim(),
      reporterLocation: reporterLocation.trim(),
      featuredImage: featuredImage.trim(),
      featuredImageCaption: featuredImageCaption.trim(),
      featuredImageAlt: featuredImageAlt.trim(),
      gallery,
      status: finalStatus,
      scheduledAt,
      isFeatured,
      isEditorsChoice,
      isPopular,
      isBreaking,
      isVideo,
      videoDuration: videoDuration.trim(),
      metaTitle: metaTitle.trim(),
      metaDescription: metaDescription.trim(),
      views: initial?.views || 0,
      publishedAt: initial?.publishedAt || new Date().toISOString(),
    };

    try {
      const res = initial
        ? await updateArticle(initial.id, payload)
        : await createArticle(payload);
      onSaved(
        res.gitSynced
          ? 'সংবাদ সংরক্ষণ ও GitHub-এ কমিট করা হয়েছে।'
          : 'সংবাদ সফলভাবে content/articles.json ফাইলে সংরক্ষণ করা হয়েছে।'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংবাদ সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const parentCategories = categories.filter((c) => !c.parentSlug);
  const childCategories = categories.filter((c) => c.parentSlug === categorySlug);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
            {initial ? 'সংবাদ সম্পাদনা করুন' : 'নতুন সংবাদ লিখুন'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            বাংলা ইউনিকোড সমর্থিত সমৃদ্ধ সম্পাদক ও লাইভ প্রিভিউ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode((v) => !v)}
            className="px-3.5 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{previewMode ? 'সম্পাদক' : 'প্রিভিউ'}</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-sm cursor-pointer"
          >
            বাতিল
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={(e) => handleSubmit(e, 'draft')}
            className="px-3.5 py-2 text-xs font-medium bg-slate-800 text-white hover:bg-slate-700 rounded-sm disabled:opacity-60 cursor-pointer"
          >
            খসড়া সংরক্ষণ
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium bg-red-700 hover:bg-red-800 text-white rounded-sm flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : status === 'published' ? 'প্রকাশ / হালনাগাদ' : 'সংরক্ষণ করুন'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 text-sm bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-900 rounded-sm">
          {error}
        </div>
      )}

      {previewMode ? (
        <div className="max-w-[780px] mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-sm">
          <div className="text-xs font-semibold text-red-700 dark:text-red-400 mb-2">
            {categories.find((c) => c.slug === categorySlug)?.name || categorySlug}
          </div>
          <h1 className="font-serif text-3xl font-bold text-slate-950 dark:text-white leading-snug">
            {title || 'শিরোনাম এখানে দেখাবে'}
          </h1>
          {subtitle && <p className="mt-2 text-base text-slate-600 dark:text-slate-300">{subtitle}</p>}
          <div className="mt-3 text-xs text-slate-500">
            {reporter} · {reporterLocation}
          </div>
          <div className="my-5">
            <PortalImage src={featuredImage} alt={featuredImageAlt || title} aspectClass="aspect-[16/9]" />
            {featuredImageCaption && (
              <p className="mt-2 text-xs text-slate-500">{featuredImageCaption}</p>
            )}
          </div>
          <SafeRichText content={content || 'বিস্তারিত সংবাদ এখানে দেখাবে...'} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Main Editor */}
          <div className="lg:col-span-8 space-y-5">
            <label className="block text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-200">সংবাদের শিরোনাম *</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="আকর্ষণীয় বাংলা শিরোনাম লিখুন..."
                className="mt-1.5 w-full px-3.5 py-2.5 text-base font-serif border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm focus:outline-none focus:border-red-700"
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-200">উপ-শিরোনাম</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="সংক্ষিপ্ত সহায়ক শিরোনাম (ঐচ্ছিক)"
                className="mt-1.5 w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm focus:outline-none focus:border-red-700"
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-200">সংক্ষিপ্ত সারসংক্ষেপ (Excerpt) *</span>
              <textarea
                required
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="হোমপেজ ও সোশ্যাল শেয়ারিংয়ের জন্য সংক্ষিপ্ত বিবরণ..."
                className="mt-1.5 w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm focus:outline-none focus:border-red-700"
              />
            </label>

            {/* Rich Text Toolbar & Editor */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  বিস্তারিত সংবাদ *
                </span>
                <div className="flex flex-wrap items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-sm p-1 bg-slate-50 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => insertFormatting('## ', '', 'উপ-শিরোনাম')}
                    title="শিরোনাম"
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-sm cursor-pointer"
                  >
                    <Heading2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('**', '**', 'গাঢ় লেখা')}
                    title="বোল্ড"
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-sm cursor-pointer"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('*', '*', 'বাঁকা লেখা')}
                    title="ইটালিক"
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-sm cursor-pointer"
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('> ', '', 'উদ্ধৃতি')}
                    title="উদ্ধৃতি"
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-sm cursor-pointer"
                  >
                    <Quote className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('- ', '', 'তালিকার তথ্য')}
                    title="তালিকা"
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-sm cursor-pointer"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n![ছবির ক্যাপশন](', ')\n', '/src/assets/images/national_dhaka_metro_1797818415287.jpg')}
                    title="ছবি যুক্ত করুন"
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-sm cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <textarea
                ref={textareaRef}
                required
                rows={13}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="এখানে বাংলায় সম্পূর্ণ সংবাদ লিখুন... (নতুন অনুচ্ছেদের জন্য দুইবার Enter চাপুন)"
                className="w-full px-3.5 py-3 text-[15px] font-serif leading-relaxed border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm focus:outline-none focus:border-red-700"
              />
            </div>

            {/* Inline Gallery */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  অতিরিক্ত ছবির গ্যালারি
                </span>
                <label className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-sm flex items-center gap-1.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>ছবি আপলোড</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFileUpload(e, 'gallery')}
                    className="hidden"
                  />
                </label>
              </div>

              {gallery.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-2.5 border border-slate-200 dark:border-slate-800 rounded-sm">
                  <img src={item.url} alt="" className="w-16 h-12 object-cover rounded-sm shrink-0" />
                  <input
                    type="text"
                    value={item.caption}
                    onChange={(e) =>
                      setGallery((prev) =>
                        prev.map((g, i) => (i === idx ? { ...g, caption: e.target.value } : g))
                      )
                    }
                    placeholder="ছবির ক্যাপশন"
                    className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-sm cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setGallery((prev) => [...prev, { url: PRESET_IMAGES[0].url, caption: '' }])}
                className="text-xs text-red-700 dark:text-red-400 flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> URL দিয়ে গ্যালারি ছবি যোগ করুন
              </button>
            </div>
          </div>

          {/* Right Metadata Sidebar */}
          <div className="lg:col-span-4 space-y-5">
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-4 rounded-sm">
              <label className="block text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">প্রকাশের অবস্থা</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ArticleStatus)}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                >
                  <option value="published">প্রকাশিত (Published)</option>
                  <option value="draft">খসড়া (Draft)</option>
                  <option value="scheduled">নির্ধারিত সময় (Scheduled)</option>
                  <option value="unpublished">অপ্রকাশিত (Unpublished)</option>
                </select>
              </label>

              {status === 'scheduled' && (
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">শিডিউল সময়</span>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                  />
                </label>
              )}

              <label className="block text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">URL স্লাগ (ইংরেজি অক্ষরে) *</span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-'))}
                  placeholder="dhaka-metro-update"
                  className="mt-1 w-full px-3 py-2 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                />
              </label>

              <div className="grid grid-cols-1 gap-3">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">বিভাগ</span>
                  <select
                    value={categorySlug}
                    onChange={(e) => {
                      setCategorySlug(e.target.value);
                      setSubcategorySlug('');
                    }}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                  >
                    {parentCategories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                {childCategories.length > 0 && (
                  <label className="block text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">উপবিভাগ</span>
                    <select
                      value={subcategorySlug}
                      onChange={(e) => setSubcategorySlug(e.target.value)}
                      className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                    >
                      <option value="">নির্বাচন করুন</option>
                      {childCategories.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">প্রতিবেদক</span>
                <input
                  type="text"
                  required
                  value={reporter}
                  onChange={(e) => setReporter(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs">
                  <span className="text-slate-600 dark:text-slate-400">পদবি</span>
                  <input
                    type="text"
                    value={reporterRole}
                    onChange={(e) => setReporterRole(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-slate-600 dark:text-slate-400">স্থান</span>
                  <input
                    type="text"
                    value={reporterLocation}
                    onChange={(e) => setReporterLocation(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">ট্যাগ (কমা দিয়ে)</span>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="ঢাকা, মেট্রোরেল, উন্নয়ন"
                  className="mt-1 w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                />
              </label>
            </div>

            {/* Featured Image */}
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3 rounded-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">প্রধান ছবি</span>
                <label className="px-2.5 py-1 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-sm cursor-pointer flex items-center gap-1">
                  <Upload className="w-3 h-3" />
                  <span>{uploading ? 'আপলোড...' : 'আপলোড'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFileUpload(e, 'featured')}
                    className="hidden"
                  />
                </label>
              </div>
              {featuredImage && (
                <div className="relative">
                  <PortalImage src={featuredImage} alt={featuredImageAlt || title} aspectClass="aspect-[16/9]" />
                  <button
                    type="button"
                    onClick={() => setFeaturedImage('')}
                    className="absolute top-2 right-2 p-1 bg-black/70 text-white rounded-full cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <input
                type="text"
                value={featuredImage}
                onChange={(e) => setFeaturedImage(e.target.value)}
                placeholder="/uploads/... অথবা https://..."
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
              />
              <select
                value=""
                onChange={(e) => e.target.value && setFeaturedImage(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
              >
                <option value="">সংরক্ষিত ছবি থেকে বাছাই করুন</option>
                {PRESET_IMAGES.map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={featuredImageCaption}
                onChange={(e) => setFeaturedImageCaption(e.target.value)}
                placeholder="ছবির ক্যাপশন"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
              />
              <input
                type="text"
                value={featuredImageAlt}
                onChange={(e) => setFeaturedImageAlt(e.target.value)}
                placeholder="SEO Alt টেক্সট"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
              />
            </div>

            {/* Placement Toggles */}
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2.5 text-xs rounded-sm">
              <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">হোমপেজ ও বিশেষ অবস্থান</div>
              {[
                { label: 'প্রধান সংবাদ (Featured)', checked: isFeatured, set: setIsFeatured },
                { label: 'সম্পাদকের পছন্দ', checked: isEditorsChoice, set: setIsEditorsChoice },
                { label: 'জনপ্রিয় তালিকা', checked: isPopular, set: setIsPopular },
                { label: 'জরুরি সংবাদ (Breaking)', checked: isBreaking, set: setIsBreaking },
                { label: 'ভিডিও সংবাদ', checked: isVideo, set: setIsVideo },
              ].map((t) => (
                <label key={t.label} className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-700 dark:text-slate-300">{t.label}</span>
                  <input
                    type="checkbox"
                    checked={t.checked}
                    onChange={(e) => t.set(e.target.checked)}
                    className="accent-red-700 w-4 h-4"
                  />
                </label>
              ))}
              {isVideo && (
                <input
                  type="text"
                  value={videoDuration}
                  onChange={(e) => setVideoDuration(e.target.value)}
                  placeholder="ভিডিও দৈর্ঘ্য (যেমন ০৩:৪৫)"
                  className="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
                />
              )}
            </div>

            {/* SEO Overrides */}
            <div className="p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2.5 text-xs rounded-sm">
              <div className="font-semibold text-slate-800 dark:text-slate-200">SEO ও Facebook শেয়ারিং</div>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="কাস্টম মেটা টাইটেল (ঐচ্ছিক)"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
              />
              <textarea
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="কাস্টম মেটা বিবরণ (ঐচ্ছিক)"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-sm"
              />
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
