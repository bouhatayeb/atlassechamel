import { useState } from 'react';
import type { CountryRecord } from '../types/atlas';

interface FlagMarkProps {
  country: Pick<CountryRecord, 'nameAr' | 'cca2' | 'flagSvg' | 'flagPng' | 'flagEmoji'>;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<FlagMarkProps['size']>, string> = {
  sm: 'w-6 h-4 text-[10px]',
  md: 'w-9 h-6 text-xs',
  lg: 'w-14 h-9 text-sm',
  xl: 'w-24 h-16 text-xl',
};

export function FlagMark({ country, className = '', size = 'md' }: FlagMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = !imgFailed ? country.flagSvg || country.flagPng : undefined;

  if (src) {
    return (
      <span
        className={`inline-flex shrink-0 overflow-hidden rounded-[2px] border border-stone-300/70 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 ${SIZE_CLASSES[size]} ${className}`}
      >
        <img
          src={src}
          alt={`علم ${country.nameAr}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[2px] border border-stone-300/70 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 font-medium text-stone-700 dark:text-slate-200 select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-label={`علم ${country.nameAr}`}
    >
      {country.flagEmoji || country.cca2}
    </span>
  );
}
