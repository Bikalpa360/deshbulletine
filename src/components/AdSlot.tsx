import type { AdSlotConfig, AdsConfig } from '../types/cms.ts';

interface AdSlotProps {
  ads: AdsConfig;
  location: AdSlotConfig['location'];
  className?: string;
}

export function AdSlot({ ads, location, className = '' }: AdSlotProps) {
  const slot = ads.banners.find((b) => b.location === location);
  if (!slot || !slot.enabled) return null;

  const hasCode = Boolean(slot.code && slot.code.trim() && !slot.code.trim().startsWith('<!--'));
  const visibilityClass = `${slot.desktopEnabled ? 'md:flex' : 'md:hidden'} ${
    slot.mobileEnabled ? 'flex' : 'hidden'
  }`;

  // When authorized admin Adsterra script code is saved and global ads are enabled,
  // render it isolated inside a sandboxed iframe srcDoc so it cannot alter host DOM or cookies.
  if (ads.globalEnabled && hasCode) {
    return (
      <div
        className={`no-print ${visibilityClass} justify-center my-4 ${className}`}
        aria-label="বিজ্ঞাপন"
      >
        <div className="text-center">
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mb-1">বিজ্ঞাপন</div>
          <iframe
            title={slot.name}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            srcDoc={`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;display:flex;justify-content:center;align-items:center;background:transparent;overflow:hidden;}</style></head><body>${slot.code}</body></html>`}
            width={slot.width}
            height={slot.height}
            className="max-w-full border-0 overflow-hidden"
            loading="lazy"
          />
        </div>
      </div>
    );
  }

  // Editorial reserved placeholder frame (only when slot is enabled without live publisher code)
  return (
    <div
      className={`no-print ${visibilityClass} justify-center my-4 ${className}`}
      aria-label="বিজ্ঞাপনের স্থান"
    >
      <div
        style={{ maxWidth: `${slot.width}px` }}
        className="w-full min-h-[76px] border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left"
      >
        <div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            বিজ্ঞাপনের স্থান · {slot.name}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {slot.note || `Adsterra ${slot.width}×${slot.height}`}
          </p>
        </div>
        <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums whitespace-nowrap shrink-0">
          {slot.width} × {slot.height}
        </span>
      </div>
    </div>
  );
}
