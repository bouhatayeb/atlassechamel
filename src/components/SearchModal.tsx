import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowLeft } from 'lucide-react';
import type { ContinentId, CountryRecord, RestCountryEnrichment } from '../types/atlas';
import { CONTINENTS, CONTINENTS_BY_ID } from '../data/continents';
import { formatCompactPop, mergeCountryEnrichment, searchCountries } from '../data/countries';
import { normalizeArabic } from '../data/arabicTranslations';
import { FlagMark } from './FlagMark';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  countries: CountryRecord[];
  enrichments: Record<string, RestCountryEnrichment>;
  onSelectCountry: (cca3: string) => void;
  onSelectContinent: (continentId: ContinentId) => void;
}

export function SearchModal({
  open,
  onClose,
  countries,
  enrichments,
  onSelectCountry,
  onSelectContinent,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const matchedContinents = useMemo(() => {
    const q = normalizeArabic(query);
    if (!q) return CONTINENTS;
    return CONTINENTS.filter(
      (c) => normalizeArabic(c.nameAr).includes(q) || normalizeArabic(c.nameEn).includes(q),
    );
  }, [query]);

  const matchedCountries = useMemo(() => {
    const list = searchCountries(countries, query);
    return list.slice(0, query.trim() ? 24 : 12);
  }, [countries, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-16 sm:pt-24 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="البحث الشامل في الأطلس"
    >
      <div
        className="w-full max-w-2xl border border-[#d6cfc2] dark:border-slate-700 bg-[#faf9f6] dark:bg-[#131b26] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#e2ddd2] dark:border-slate-800 px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-[#5a544c] dark:text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن دولة، عاصمة، لغة، عملة، أو قارة..."
            className="w-full bg-transparent text-base text-[#1a1816] dark:text-slate-100 placeholder:text-[#766e64] dark:placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5a544c] dark:text-slate-400 hover:text-[#1a1816] dark:hover:text-white transition-colors"
            aria-label="إغلاق البحث"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[68vh] overflow-y-auto divide-y divide-[#e2ddd2] dark:divide-slate-800">
          {matchedContinents.length > 0 && (
            <div className="p-4">
              <div className="mb-2.5 text-xs font-medium text-[#766e64] dark:text-slate-400">
                القارات
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {matchedContinents.map((cont) => (
                  <button
                    key={cont.id}
                    type="button"
                    onClick={() => {
                      onSelectContinent(cont.id);
                      onClose();
                    }}
                    className="flex items-center justify-between px-3 py-2 text-right text-sm text-[#1a1816] dark:text-slate-100 hover:bg-[#f1eee7] dark:hover:bg-slate-800 transition-colors"
                  >
                    <span>{cont.nameAr}</span>
                    <span className="text-xs text-[#766e64] dark:text-slate-400">{cont.nameEn}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-4">
            <div className="mb-2.5 flex items-center justify-between text-xs font-medium text-[#766e64] dark:text-slate-400">
              <span>الدول والأقاليم</span>
              <span className="tabular-nums">
                {query.trim() ? `${searchCountries(countries, query).length} نتيجة` : 'مختارات سريعة'}
              </span>
            </div>

            {matchedCountries.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#5a544c] dark:text-slate-400">
                لم يتم العثور على نتائج مطابقة لـ «{query}». جرّب البحث باسم الدولة بالعربية أو الإنجليزية أو اسم العاصمة.
              </div>
            ) : (
              <div className="divide-y divide-[#ebe6dc] dark:divide-slate-800/70">
                {matchedCountries.map((base) => {
                  const c = mergeCountryEnrichment(base, enrichments[base.cca3]);
                  const contName = CONTINENTS_BY_ID[c.continentId].nameAr;
                  return (
                    <button
                      key={c.cca3}
                      type="button"
                      onClick={() => {
                        onSelectCountry(c.cca3);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-4 py-2.5 px-2 text-right hover:bg-[#f1eee7] dark:hover:bg-slate-800/80 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FlagMark country={c} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[#1a1816] dark:text-slate-100">
                            {c.nameAr}
                          </div>
                          <div className="truncate text-xs text-[#766e64] dark:text-slate-400">
                            <span>{c.capitalAr[0] || c.nameEn}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{contName}</span>
                            {c.population ? (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span className="tabular-nums">{formatCompactPop(c.population)}</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <ArrowLeft className="h-4 w-4 shrink-0 text-[#766e64] dark:text-slate-500" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
