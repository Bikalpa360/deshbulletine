import { useEffect, useRef, useState } from 'react';
import type { AdSlotConfig, AdsConfig } from '../types/cms.ts';

interface AdSlotProps {
  ads: AdsConfig;
  location: AdSlotConfig['location'];
  className?: string;
}

export function AdSlot({ ads, location, className = '' }: AdSlotProps) {
  const slot = ads.banners.find((b) => b.location === location);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);

  const hasCode = Boolean(slot?.code && slot.code.trim() && !slot.code.trim().startsWith('<!--'));
  const shouldRenderLive = Boolean(slot && slot.enabled && ads.globalEnabled && hasCode);

  useEffect(() => {
    if (!shouldRenderLive || !slot || !containerRef.current) return;
    const updateScale = () => {
      if (!containerRef.current || !slot.width) return;
      const availableWidth = containerRef.current.clientWidth;
      if (availableWidth > 0 && availableWidth < slot.width) {
        setScale(availableWidth / slot.width);
      } else {
        setScale(1);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [shouldRenderLive, slot]);

  useEffect(() => {
    if (!shouldRenderLive || !slot) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;

    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent;display:flex;justify-content:center;align-items:center;min-height:100%;}</style></head><body>${slot.code}</body></html>`;
    doc.open();
    doc.write(html);
    doc.close();
  }, [shouldRenderLive, slot?.id, slot?.code, slot?.width, slot?.height]);

  if (!slot || !slot.enabled) return null;

  const visibilityClass = `${slot.desktopEnabled ? 'md:flex' : 'md:hidden'} ${
    slot.mobileEnabled ? 'flex' : 'hidden'
  }`;

  if (shouldRenderLive) {
    const scaledHeight = Math.max(1, Math.round(slot.height * scale));
    return (
      <div
        className={`no-print ${visibilityClass} justify-center my-4 ${className}`}
        aria-label="বিজ্ঞাপন"
      >
        <div ref={containerRef} className="w-full max-w-full flex flex-col items-center">
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mb-1">বিজ্ঞাপন</div>
          <div
            className="overflow-hidden flex justify-center w-full"
            style={{ height: `${scaledHeight}px` }}
          >
            <iframe
              key={`${slot.id}-${slot.width}x${slot.height}`}
              ref={iframeRef}
              title={slot.name}
              width={slot.width}
              height={slot.height}
              scrolling="no"
              className="border-0 overflow-hidden shrink-0"
              style={{
                width: `${slot.width}px`,
                height: `${slot.height}px`,
                transform: scale < 1 ? `scale(${scale})` : undefined,
                transformOrigin: 'top center',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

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
