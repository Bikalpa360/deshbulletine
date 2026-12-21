import { useState } from 'react';
import { Check, Copy, Download, Plus, Save, Trash2 } from 'lucide-react';
import type {
  AdsConfig,
  BreakingConfig,
  Category,
  NavItem,
  SiteSettings,
} from '../../types/cms.ts';
import {
  inspectConfigFile,
  saveAds,
  saveBreaking,
  saveCategories,
  saveNavigation,
  saveSettings,
} from '../../lib/api.ts';

export function CategoriesManager({
  initial,
  onUpdated,
}: {
  initial: Category[];
  onUpdated: (msg: string) => void;
}) {
  const [items, setItems] = useState<Category[]>(initial);
  const [saving, setSaving] = useState(false);

  const addCategory = () => {
    setItems((prev) => [
      ...prev,
      {
        slug: `cat-${prev.length + 1}`,
        name: 'নতুন বিভাগ',
        englishName: 'New Category',
        description: '',
        order: prev.length + 1,
        enabled: true,
      },
    ]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveCategories(items);
      onUpdated('বিভাগসমূহ content/categories.json ফাইলে সংরক্ষিত হয়েছে।');
    } catch (err) {
      onUpdated(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
          বিভাগ ব্যবস্থাপনা
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addCategory}
            className="px-3.5 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> নতুন বিভাগ
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" /> সংরক্ষণ করুন
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((cat, idx) => (
          <div
            key={`${cat.slug}-${idx}`}
            className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
          >
            <input
              type="text"
              value={cat.name}
              onChange={(e) =>
                setItems((prev) => prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c)))
              }
              placeholder="বাংলা নাম"
              className="md:col-span-2 px-2.5 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
            />
            <input
              type="text"
              value={cat.slug}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((c, i) =>
                    i === idx ? { ...c, slug: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') } : c
                  )
                )
              }
              placeholder="slug"
              className="md:col-span-2 px-2.5 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
            />
            <input
              type="text"
              value={cat.description}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((c, i) => (i === idx ? { ...c, description: e.target.value } : c))
                )
              }
              placeholder="বিবরণ"
              className="md:col-span-4 px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
            />
            <input
              type="number"
              value={cat.order}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((c, i) => (i === idx ? { ...c, order: Number(e.target.value) } : c))
                )
              }
              className="md:col-span-1 px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm tabular-nums"
            />
            <label className="md:col-span-2 flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={cat.enabled}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((c, i) => (i === idx ? { ...c, enabled: e.target.checked } : c))
                  )
                }
                className="accent-red-700"
              />
              <span>সক্রিয়</span>
            </label>
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
              aria-label="মুছুন"
              className="md:col-span-1 justify-self-end p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-sm cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BreakingManager({
  initial,
  onUpdated,
}: {
  initial: BreakingConfig;
  onUpdated: (msg: string) => void;
}) {
  const [config, setConfig] = useState<BreakingConfig>(initial);
  const [saving, setSaving] = useState(false);

  const addItem = () => {
    setConfig((prev) => ({
      ...prev,
      items: [
        {
          id: `brk-${Date.now()}`,
          text: '',
          priority: 'normal',
          enabled: true,
          createdAt: new Date().toISOString(),
        },
        ...prev.items,
      ],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveBreaking(config);
      onUpdated('জরুরি সংবাদ content/breaking.json ফাইলে সংরক্ষিত হয়েছে।');
    } catch (err) {
      onUpdated(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
          জরুরি সংবাদ (Breaking News)
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addItem}
            className="px-3.5 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> নতুন শিরোনাম
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" /> সংরক্ষণ করুন
          </button>
        </div>
      </div>

      <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
            className="accent-red-700 w-4 h-4"
          />
          <span className="font-medium">টিকার প্রদর্শন চালু</span>
        </label>
        <label className="text-xs">
          <span className="text-slate-600 dark:text-slate-400">লেবেল</span>
          <input
            type="text"
            value={config.label}
            onChange={(e) => setConfig({ ...config, label: e.target.value })}
            className="mt-1 w-full px-3 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
          />
        </label>
        <label className="text-xs">
          <span className="text-slate-600 dark:text-slate-400 tabular-nums">
            গতি ({config.speedSeconds} সেকেন্ড/চক্র)
          </span>
          <input
            type="range"
            min={15}
            max={90}
            value={config.speedSeconds}
            onChange={(e) => setConfig({ ...config, speedSeconds: Number(e.target.value) })}
            className="mt-2 w-full accent-red-700"
          />
        </label>
      </div>

      <div className="space-y-3">
        {config.items.map((item, idx) => (
          <div
            key={item.id}
            className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
          >
            <input
              type="text"
              value={item.text}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  items: prev.items.map((it, i) => (i === idx ? { ...it, text: e.target.value } : it)),
                }))
              }
              placeholder="জরুরি সংবাদের শিরোনাম..."
              className="md:col-span-5 px-3 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
            />
            <input
              type="text"
              value={item.articleSlug || ''}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  items: prev.items.map((it, i) =>
                    i === idx ? { ...it, articleSlug: e.target.value } : it
                  ),
                }))
              }
              placeholder="সংশ্লিষ্ট স্লাগ (ঐচ্ছিক)"
              className="md:col-span-3 px-2.5 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
            />
            <select
              value={item.priority}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  items: prev.items.map((it, i) =>
                    i === idx ? { ...it, priority: e.target.value as 'high' | 'normal' } : it
                  ),
                }))
              }
              className="md:col-span-2 px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
            >
              <option value="high">উচ্চ অগ্রাধিকার</option>
              <option value="normal">সাধারণ</option>
            </select>
            <label className="md:col-span-1 flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={item.enabled}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    items: prev.items.map((it, i) =>
                      i === idx ? { ...it, enabled: e.target.checked } : it
                    ),
                  }))
                }
                className="accent-red-700"
              />
              <span>চালু</span>
            </label>
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  items: prev.items.filter((_, i) => i !== idx),
                }))
              }
              className="md:col-span-1 justify-self-end p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-sm cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NavigationManager({
  initial,
  onUpdated,
}: {
  initial: NavItem[];
  onUpdated: (msg: string) => void;
}) {
  const [items, setItems] = useState<NavItem[]>(initial);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveNavigation(items);
      onUpdated('নেভিগেশন মেনু content/navigation.json ফাইলে সংরক্ষিত হয়েছে।');
    } catch (err) {
      onUpdated(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
          মেনু ও সাবমেনু ব্যবস্থাপনা
        </h2>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" /> সংরক্ষণ করুন
        </button>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={item.id} className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <input
                type="text"
                value={item.label}
                onChange={(e) =>
                  setItems((prev) => prev.map((m, i) => (i === idx ? { ...m, label: e.target.value } : m)))
                }
                className="sm:col-span-4 px-3 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
              />
              <input
                type="text"
                value={item.slug}
                onChange={(e) =>
                  setItems((prev) => prev.map((m, i) => (i === idx ? { ...m, slug: e.target.value } : m)))
                }
                className="sm:col-span-4 px-3 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
              />
              <input
                type="number"
                value={item.order}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((m, i) => (i === idx ? { ...m, order: Number(e.target.value) } : m))
                  )
                }
                className="sm:col-span-2 px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm tabular-nums"
              />
              <label className="sm:col-span-2 flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((m, i) => (i === idx ? { ...m, enabled: e.target.checked } : m))
                    )
                  }
                  className="accent-red-700"
                />
                <span>প্রদর্শন</span>
              </label>
            </div>
            {item.children && item.children.length > 0 && (
              <div className="pl-5 border-l-2 border-slate-200 dark:border-slate-700 space-y-2">
                {item.children.map((child, cIdx) => (
                  <div key={child.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs">
                    <input
                      type="text"
                      value={child.label}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((m, i) =>
                            i === idx
                              ? {
                                  ...m,
                                  children: m.children?.map((ch, ci) =>
                                    ci === cIdx ? { ...ch, label: e.target.value } : ch
                                  ),
                                }
                              : m
                          )
                        )
                      }
                      className="sm:col-span-5 px-2.5 py-1 border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
                    />
                    <input
                      type="text"
                      value={child.slug}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((m, i) =>
                            i === idx
                              ? {
                                  ...m,
                                  children: m.children?.map((ch, ci) =>
                                    ci === cIdx ? { ...ch, slug: e.target.value } : ch
                                  ),
                                }
                              : m
                          )
                        )
                      }
                      className="sm:col-span-5 px-2.5 py-1 font-mono border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
                    />
                    <label className="sm:col-span-2 flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={child.enabled}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((m, i) =>
                              i === idx
                                ? {
                                    ...m,
                                    children: m.children?.map((ch, ci) =>
                                      ci === cIdx ? { ...ch, enabled: e.target.checked } : ch
                                    ),
                                  }
                                : m
                            )
                          )
                        }
                        className="accent-red-700"
                      />
                      <span>চালু</span>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdsManager({
  initial,
  onUpdated,
}: {
  initial: AdsConfig;
  onUpdated: (msg: string) => void;
}) {
  const [ads, setAds] = useState<AdsConfig>(initial);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveAds(ads);
      onUpdated('অ্যাডস্টেরা বিজ্ঞাপন সেটিংস content/ads.json ফাইলে সংরক্ষিত হয়েছে।');
    } catch (err) {
      onUpdated(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
            অ্যাডস্টেরা (Adsterra) বিজ্ঞাপন ব্যবস্থাপনা
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            শুধুমাত্র অনুমোদিত অ্যাডমিন স্ক্রিপ্ট কোড এখানে পেস্ট করুন। কোনো হার্ডকোডেড পাবলিশার আইডি ব্যবহৃত হয়নি।
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" /> সংরক্ষণ করুন
        </button>
      </div>

      <div className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm space-y-4">
        <label className="flex items-center justify-between text-sm font-medium cursor-pointer">
          <span>গ্লোবাল বিজ্ঞাপন স্ক্রিপ্ট চালু করুন (প্রোডাকশন / Netlify)</span>
          <input
            type="checkbox"
            checked={ads.globalEnabled}
            onChange={(e) => setAds({ ...ads, globalEnabled: e.target.checked })}
            className="accent-red-700 w-4 h-4"
          />
        </label>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span className="font-medium">Popunder Ads</span>
            <input
              type="checkbox"
              checked={ads.popunderEnabled}
              onChange={(e) => setAds({ ...ads, popunderEnabled: e.target.checked })}
              className="accent-red-700 w-4 h-4"
            />
          </label>
          <textarea
            rows={2}
            value={ads.popunderCode}
            onChange={(e) => setAds({ ...ads, popunderCode: e.target.value })}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 rounded-sm"
          />
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span className="font-medium">Social Bar Ads</span>
            <input
              type="checkbox"
              checked={ads.socialBarEnabled}
              onChange={(e) => setAds({ ...ads, socialBarEnabled: e.target.checked })}
              className="accent-red-700 w-4 h-4"
            />
          </label>
          <textarea
            rows={2}
            value={ads.socialBarCode}
            onChange={(e) => setAds({ ...ads, socialBarCode: e.target.value })}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 rounded-sm"
          />
        </div>
      </div>

      <div className="space-y-4">
        {ads.banners.map((slot, idx) => (
          <div
            key={slot.id}
            className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">{slot.name}</div>
                <div className="text-xs text-slate-500 font-mono">
                  {slot.location} · {slot.width}×{slot.height}
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slot.enabled}
                    onChange={(e) =>
                      setAds((prev) => ({
                        ...prev,
                        banners: prev.banners.map((b, i) =>
                          i === idx ? { ...b, enabled: e.target.checked } : b
                        ),
                      }))
                    }
                    className="accent-red-700"
                  />
                  <span>সক্রিয়</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slot.desktopEnabled}
                    onChange={(e) =>
                      setAds((prev) => ({
                        ...prev,
                        banners: prev.banners.map((b, i) =>
                          i === idx ? { ...b, desktopEnabled: e.target.checked } : b
                        ),
                      }))
                    }
                    className="accent-red-700"
                  />
                  <span>ডেস্কটপ</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slot.mobileEnabled}
                    onChange={(e) =>
                      setAds((prev) => ({
                        ...prev,
                        banners: prev.banners.map((b, i) =>
                          i === idx ? { ...b, mobileEnabled: e.target.checked } : b
                        ),
                      }))
                    }
                    className="accent-red-700"
                  />
                  <span>মোবাইল</span>
                </label>
              </div>
            </div>
            <textarea
              rows={2}
              value={slot.code}
              onChange={(e) =>
                setAds((prev) => ({
                  ...prev,
                  banners: prev.banners.map((b, i) =>
                    i === idx ? { ...b, code: e.target.value } : b
                  ),
                }))
              }
              placeholder="<!-- Adsterra ব্যানার স্ক্রিপ্ট কোড এখানে পেস্ট করুন -->"
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 rounded-sm"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SettingsManager({
  initial,
  onUpdated,
}: {
  initial: SiteSettings;
  onUpdated: (msg: string) => void;
}) {
  const [settings, setSettings] = useState<SiteSettings>(initial);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveSettings(settings);
      onUpdated('ওয়েবসাইট সেটিংস content/settings.json ফাইলে সংরক্ষিত হয়েছে।');
    } catch (err) {
      onUpdated(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const sectionLabels: { key: keyof SiteSettings['homepageSections']; label: string }[] = [
    { key: 'breakingNews', label: 'জরুরি সংবাদ টিকার' },
    { key: 'featuredLead', label: 'প্রধান সংবাদ' },
    { key: 'latestNews', label: 'সর্বশেষ সংবাদ' },
    { key: 'mostRead', label: 'সর্বাধিক পঠিত' },
    { key: 'showSidebar', label: 'সাইডবার প্রদর্শন' },
    { key: 'national', label: 'জাতীয়' },
    { key: 'politics', label: 'রাজনীতি' },
    { key: 'international', label: 'আন্তর্জাতিক' },
    { key: 'economy', label: 'অর্থনীতি' },
    { key: 'sports', label: 'খেলাধুলা' },
    { key: 'entertainment', label: 'বিনোদন' },
    { key: 'technology', label: 'প্রযুক্তি' },
    { key: 'health', label: 'স্বাস্থ্য' },
    { key: 'education', label: 'শিক্ষা' },
    { key: 'editorsChoice', label: 'সম্পাদকের পছন্দ' },
    { key: 'videoNews', label: 'ভিডিও সংবাদ' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
          ওয়েবসাইট সেটিংস
        </h2>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" /> সংরক্ষণ করুন
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm space-y-3 text-sm">
          <h3 className="font-semibold text-slate-950 dark:text-white pb-2 border-b border-slate-200 dark:border-slate-800">
            পরিচিতি ও যোগাযোগ
          </h3>
          {[
            { label: 'ওয়েবসাইটের নাম', key: 'siteName' as const },
            { label: 'ইংরেজি নাম', key: 'englishName' as const },
            { label: 'ট্যাগলাইন', key: 'tagline' as const },
            { label: 'সাইট URL', key: 'siteUrl' as const },
            { label: 'সম্পাদক', key: 'editorName' as const },
            { label: 'প্রকাশক', key: 'publisherName' as const },
            { label: 'ঠিকানা', key: 'address' as const },
            { label: 'ফোন', key: 'phone' as const },
            { label: 'ইমেইল', key: 'email' as const },
            { label: 'কপিরাইট', key: 'copyrightText' as const },
          ].map((field) => (
            <label key={field.key} className="block text-xs">
              <span className="text-slate-600 dark:text-slate-400">{field.label}</span>
              <input
                type="text"
                value={settings[field.key]}
                onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
                className="mt-1 w-full px-3 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
              />
            </label>
          ))}
        </div>

        <div className="space-y-6">
          <div className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm space-y-3 text-sm">
            <h3 className="font-semibold text-slate-950 dark:text-white pb-2 border-b border-slate-200 dark:border-slate-800">
              SEO ও অ্যানালিটিক্স
            </h3>
            <label className="block text-xs">
              <span className="text-slate-600 dark:text-slate-400">ডিফল্ট মেটা টাইটেল</span>
              <input
                type="text"
                value={settings.seo.metaTitle}
                onChange={(e) =>
                  setSettings({ ...settings, seo: { ...settings.seo, metaTitle: e.target.value } })
                }
                className="mt-1 w-full px-3 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="text-slate-600 dark:text-slate-400">ডিফল্ট মেটা বিবরণ</span>
              <textarea
                rows={2}
                value={settings.seo.metaDescription}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    seo: { ...settings.seo, metaDescription: e.target.value },
                  })
                }
                className="mt-1 w-full px-3 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="text-slate-600 dark:text-slate-400">
                Google Search Console ভেরিফিকেশন কোড
              </span>
              <input
                type="text"
                value={settings.seo.googleSiteVerification}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    seo: { ...settings.seo, googleSiteVerification: e.target.value },
                  })
                }
                className="mt-1 w-full px-3 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="text-slate-600 dark:text-slate-400">Google Analytics ID (GA4)</span>
              <input
                type="text"
                value={settings.seo.googleAnalyticsId}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    seo: { ...settings.seo, googleAnalyticsId: e.target.value },
                  })
                }
                placeholder="G-XXXXXXXXXX"
                className="mt-1 w-full px-3 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-transparent rounded-sm"
              />
            </label>
          </div>

          <div className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-sm space-y-3">
            <h3 className="font-semibold text-sm text-slate-950 dark:text-white pb-2 border-b border-slate-200 dark:border-slate-800">
              হোমপেজ সেকশন দৃশ্যমানতা
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {sectionLabels.map((s) => (
                <label key={s.key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.homepageSections[s.key]}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        homepageSections: {
                          ...settings.homepageSections,
                          [s.key]: e.target.checked,
                        },
                      })
                    }
                    className="accent-red-700"
                  />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const DEPLOY_FILES = [
  'netlify.toml',
  'public/_redirects',
  'public/admin/config.yml',
  'public/admin/index.html',
  '.env.example',
  'README.md',
];

export function DeploymentExportTab() {
  const [selectedFile, setSelectedFile] = useState<string>('netlify.toml');
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadFile = async (file: string) => {
    setSelectedFile(file);
    setLoading(true);
    try {
      const res = await inspectConfigFile(file);
      setContent(res.content);
    } catch {
      setContent('ফাইলটি লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="p-6 border border-slate-200 dark:border-slate-800 bg-slate-950 text-white rounded-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <h2 className="font-serif text-2xl font-bold">
            Netlify লাইভ ও GitHub ডিপ্লয়মেন্ট প্যাকেজ
          </h2>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            সরাসরি Netlify Drop-এ আপলোড করে তাৎক্ষণিক লাইভ করতে <strong>Netlify Live ZIP (dist)</strong> ডাউনলোড করুন। আর GitHub ও Decap CMS অটো-পাবলিশিংয়ের জন্য <strong>সোর্স ZIP</strong> ব্যবহার করুন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="/api/export-netlify-live"
            download="desh-bulletin-netlify-live-dist.zip"
            className="px-5 py-3 bg-red-700 hover:bg-red-600 text-white text-sm font-medium rounded-sm flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Netlify Live ZIP (dist)</span>
          </a>
          <a
            href="/api/export-zip"
            download="desh-bulletin-netlify-source.zip"
            className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-sm flex items-center gap-2 whitespace-nowrap border border-slate-700"
          >
            <Download className="w-4 h-4" />
            <span>GitHub সোর্স ZIP</span>
          </a>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {DEPLOY_FILES.map((file) => (
            <button
              key={file}
              type="button"
              onClick={() => loadFile(file)}
              className={`px-3 py-1.5 text-xs font-mono border rounded-sm cursor-pointer ${
                selectedFile === file && content
                  ? 'bg-slate-950 text-white border-slate-950 dark:bg-slate-100 dark:text-slate-950'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {file}
            </button>
          ))}
        </div>

        <div className="border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 rounded-sm overflow-hidden">
          <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="font-mono text-slate-300">{selectedFile}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>
          </div>
          <pre className="p-4 text-xs font-mono overflow-x-auto max-h-[420px] leading-relaxed">
            {loading
              ? 'লোড হচ্ছে...'
              : content || 'যেকোনো কনফিগারেশন ফাইল দেখতে উপরের বাটনে ক্লিক করুন।'}
          </pre>
        </div>
      </div>
    </div>
  );
}
