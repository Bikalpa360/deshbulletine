import { useState } from 'react';
import { Newspaper } from 'lucide-react';

interface PortalImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  categoryLabel?: string;
  priority?: boolean;
}

export function PortalImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  categoryLabel,
  priority = false,
}: PortalImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200/80 dark:from-slate-900 dark:via-slate-800/80 dark:to-slate-900 border border-slate-200/70 dark:border-slate-800 flex flex-col items-center justify-center p-5 text-center select-none ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-10 h-10 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 mb-2.5">
          <Newspaper className="w-5 h-5" strokeWidth={1.6} />
        </div>
        <span className="font-serif text-sm font-semibold text-slate-700 dark:text-slate-200 leading-snug">
          দেশ বুলেটিন
        </span>
        {categoryLabel && (
          <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">{categoryLabel}</span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-900 ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
