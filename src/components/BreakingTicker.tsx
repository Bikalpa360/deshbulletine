import { useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import type { BreakingConfig } from '../types/cms.ts';

interface BreakingTickerProps {
  breaking: BreakingConfig;
  onSelectArticle: (slug: string) => void;
}

export function BreakingTicker({ breaking, onSelectArticle }: BreakingTickerProps) {
  const [paused, setPaused] = useState(false);

  const activeItems = breaking.items
    .filter((i) => i.enabled)
    .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === 'high' ? -1 : 1));

  if (!breaking.enabled || activeItems.length === 0) return null;

  const durationStyle = {
    '--ticker-duration': `${Math.max(12, breaking.speedSeconds || 38)}s`,
  } as CSSProperties;

  return (
    <div className="bg-slate-950 dark:bg-slate-900 text-white border-b border-slate-800 no-print">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex items-stretch h-10">
        <div className="bg-red-700 px-3.5 md:px-4 flex items-center text-xs md:text-sm font-semibold whitespace-nowrap shrink-0">
          {breaking.label || 'জরুরি সংবাদ'}
        </div>

        <div className="flex-1 overflow-hidden relative flex items-center px-3">
          <div className={`breaking-marquee items-center gap-10 ${paused ? 'paused' : ''}`} style={durationStyle}>
            {[...activeItems, ...activeItems].map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => item.articleSlug && onSelectArticle(item.articleSlug)}
                className={`text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  item.articleSlug ? 'hover:text-red-300' : 'cursor-default'
                }`}
              >
                <span className="text-red-400 mr-2.5" aria-hidden="true">
                  •
                </span>
                {item.text}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          aria-label={paused ? 'টিকার চালু করুন' : 'টিকার থামান'}
          className="px-2.5 flex items-center justify-center text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
