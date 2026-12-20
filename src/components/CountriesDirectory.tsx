import { useMemo, useState } from 'react';
import { ArrowLeft, LayoutGrid, List, Search } from 'lucide-react';
import type { ContinentId, CountryRecord, RestCountryEnrichment } from '../types/atlas';
import { CONTINENTS, CONTINENTS_BY_ID } from '../data/continents';
import {
  formatArea,
  formatCompactPop,
  formatDensity,
  mergeCountryEnrichment,
  searchCountries,
} from '../data/countries';
import { FlagMark } from './FlagMark';

interface CountriesDirectoryProps {
  countries: CountryRecord[];
  enrichments: Record<string, RestCountryEnrichment>;
  initialContinent?: ContinentId | 'all';
  onSelectCountry: (cca3: string) => void;
  title?: string;
  subtitle?: string;
  hideContinentTabs?: boolean;
}

type SortKey = 'name' | 'population' | 'area';
type StatusFilter = 'all' | 'un' | 'territory' | 'landlocked' | 'coastal';

export function CountriesDirectory({
  countries,
  enrichments,
  initialContinent = 'all',
  onSelectCountry,
  title = 'دليل دول العالم وأقاليمه',
  subtitle = 'تصفح جميع الدول والأقاليم المعترف بها عالمياً مع الفرز والبحث حسب القارة والحالة الجغرافية والسيادية.',
  hideContinentTabs = false,
}: CountriesDirectoryProps) {
  const [continentFilter, setContinentFilter] = useState<ContinentId | 'all'>(initialContinent);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('population');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const enrichedCountries = useMemo(
    () => countries.map((c) => mergeCountryEnrichment(c, enrichments[c.cca3])),
    [countries, enrichments],
  );

  const filtered = useMemo(() => {
    let list = enrichedCountries;
    if (!hideContinentTabs && continentFilter !== 'all') {
      list = list.filter((c) => c.continentId === continentFilter);
    }
    if (statusFilter === 'un') list = list.filter((c) => c.unMember);
    if (statusFilter === 'territory') list = list.filter((c) => !c.unMember);
    if (statusFilter === 'landlocked') list = list.filter((c) => c.landlocked);
    if (statusFilter === 'coastal') list = list.filter((c) => !c.landlocked);

    if (query.trim()) {
      list = searchCountries(list, query);
    }

    const sorted = [...list];
    if (sortBy === 'name') {
      sorted.sort((a, b) => a.nameAr.localeCompare(b.nameAr, 'ar'));
    } else if (sortBy === 'area') {
      sorted.sort((a, b) => b.areaKm2 - a.areaKm2);
    } else {
      sorted.sort((a, b) => (b.population ?? -1) - (a.population ?? -1) || b.areaKm2 - a.areaKm2);
    }
    return sorted;
  }, [enrichedCountries, hideContinentTabs, continentFilter, statusFilter, query, sortBy]);

  return (
    <section className="space-y-6">
      <div className="border-b border-[#e2ddd2] dark:border-slate-800 pb-5">
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#1a1816] dark:text-slate-50">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#5a544c] dark:text-slate-400 leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* Continent segmented filter */}
      {!hideContinentTabs && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#e2ddd2] dark:border-slate-800 pb-4">
          <button
            type="button"
            onClick={() => setContinentFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              continentFilter === 'all'
                ? 'bg-[#1b3b6f] text-white dark:bg-sky-500 dark:text-[#0e131b]'
                : 'text-[#5a544c] dark:text-slate-300 hover:bg-[#f1eee7] dark:hover:bg-slate-800'
            }`}
          >
            جميع القارات
          </button>
          {CONTINENTS.map((cont) => (
            <button
              key={cont.id}
              type="button"
              onClick={() => setContinentFilter(cont.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                continentFilter === cont.id
                  ? 'bg-[#1b3b6f] text-white dark:bg-sky-500 dark:text-[#0e131b]'
                  : 'text-[#5a544c] dark:text-slate-300 hover:bg-[#f1eee7] dark:hover:bg-slate-800'
              }`}
            >
              {cont.nameAr}
            </button>
          ))}
        </div>
      )}

      {/* Search, Status Filter, Sort & View Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#766e64] dark:text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم أو العاصمة أو اللغة أو العملة..."
            className="w-full border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#131b26] py-2 pr-9 pl-3 text-sm text-[#1a1816] dark:text-slate-100 placeholder:text-[#766e64] dark:placeholder:text-slate-500 focus:border-[#1b3b6f] dark:focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="تصفية حسب التصنيف"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#131b26] px-3 py-2 text-xs text-[#1a1816] dark:text-slate-100 focus:border-[#1b3b6f] focus:outline-none"
          >
            <option value="all">جميع الدول والأقاليم</option>
            <option value="un">أعضاء الأمم المتحدة فقط</option>
            <option value="territory">أقاليم ومناطق خاصة</option>
            <option value="coastal">دول ساحلية أو جزرية</option>
            <option value="landlocked">دول حبيسة (غير ساحلية)</option>
          </select>

          <select
            aria-label="ترتيب النتائج"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#131b26] px-3 py-2 text-xs text-[#1a1816] dark:text-slate-100 focus:border-[#1b3b6f] focus:outline-none"
          >
            <option value="population">الترتيب: الأكثر سكاناً</option>
            <option value="area">الترتيب: الأكبر مساحةً</option>
            <option value="name">الترتيب: أبجدياً</option>
          </select>

          <div className="flex items-center border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#131b26]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="عرض شبكي"
              className={`p-2 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#f1eee7] dark:bg-slate-800 text-[#1b3b6f] dark:text-sky-400'
                  : 'text-[#766e64] dark:text-slate-400 hover:text-[#1a1816]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="عرض جدولي"
              className={`p-2 transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#f1eee7] dark:bg-slate-800 text-[#1b3b6f] dark:text-sky-400'
                  : 'text-[#766e64] dark:text-slate-400 hover:text-[#1a1816]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="text-xs text-[#766e64] dark:text-slate-400 tabular-nums">
        عرض {filtered.length} من أصل {countries.length} دولة وإقليماً
      </div>

      {filtered.length === 0 ? (
        <div className="border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] py-16 text-center text-sm text-[#5a544c] dark:text-slate-400">
          لا توجد نتائج تطابق معايير البحث أو التصفية الحالية.
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#e2ddd2] dark:bg-slate-800 border border-[#e2ddd2] dark:border-slate-800">
          {filtered.map((country) => (
            <button
              key={country.cca3}
              type="button"
              onClick={() => onSelectCountry(country.cca3)}
              className="group flex flex-col justify-between bg-[#faf9f6] dark:bg-[#0e131b] p-5 text-right hover:bg-white dark:hover:bg-[#141d2b] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-serif text-xl font-bold text-[#1a1816] dark:text-slate-50 group-hover:text-[#1b3b6f] dark:group-hover:text-sky-300 transition-colors truncate">
                      {country.nameAr}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-[#766e64] dark:text-slate-400">
                      <span>{country.subregionAr}</span>
                      {!country.unMember && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>إقليم خاص</span>
                        </>
                      )}
                    </div>
                  </div>
                  <FlagMark country={country} size="md" />
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-y-2.5 gap-x-4 border-t border-[#ebe6dc] dark:border-slate-800/80 pt-3.5 text-xs">
                  <div>
                    <dt className="text-[#766e64] dark:text-slate-400">العاصمة</dt>
                    <dd className="mt-0.5 font-medium text-[#1a1816] dark:text-slate-200 truncate">
                      {country.capitalAr[0] || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#766e64] dark:text-slate-400">السكان</dt>
                    <dd className="mt-0.5 font-medium text-[#1a1816] dark:text-slate-200 tabular-nums">
                      {formatCompactPop(country.population)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#766e64] dark:text-slate-400">المساحة</dt>
                    <dd className="mt-0.5 font-medium text-[#1a1816] dark:text-slate-200 tabular-nums">
                      {formatArea(country.areaKm2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#766e64] dark:text-slate-400">العملة</dt>
                    <dd className="mt-0.5 font-medium text-[#1a1816] dark:text-slate-200 truncate">
                      {country.currencies[0]?.nameAr || '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs font-medium text-[#1b3b6f] dark:text-sky-400">
                <span>قراءة الملف الكامل</span>
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26]">
          <table className="w-full min-w-[720px] text-right text-sm">
            <thead className="border-b border-[#e2ddd2] dark:border-slate-800 bg-[#f1eee7] dark:bg-[#182230] text-xs font-medium text-[#5a544c] dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">الدولة / الإقليم</th>
                <th className="px-4 py-3">العاصمة</th>
                <th className="px-4 py-3">القارة / الإقليم</th>
                <th className="px-4 py-3">السكان</th>
                <th className="px-4 py-3">المساحة</th>
                <th className="px-4 py-3">الكثافة</th>
                <th className="px-4 py-3">الصفة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebe6dc] dark:divide-slate-800/80">
              {filtered.map((country) => (
                <tr
                  key={country.cca3}
                  onClick={() => onSelectCountry(country.cca3)}
                  className="cursor-pointer hover:bg-[#faf9f6] dark:hover:bg-[#182230]/60 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <FlagMark country={country} size="sm" />
                      <div>
                        <div className="font-medium text-[#1a1816] dark:text-slate-100">
                          {country.nameAr}
                        </div>
                        <div className="text-[11px] text-[#766e64] dark:text-slate-400">
                          {country.nameEn}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#282421] dark:text-slate-200">
                    {country.capitalAr[0] || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5a544c] dark:text-slate-400">
                    {CONTINENTS_BY_ID[country.continentId].nameAr} · {country.subregionAr}
                  </td>
                  <td className="px-4 py-3 text-[#282421] dark:text-slate-200 tabular-nums">
                    {formatCompactPop(country.population)}
                  </td>
                  <td className="px-4 py-3 text-[#282421] dark:text-slate-200 tabular-nums">
                    {formatArea(country.areaKm2)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5a544c] dark:text-slate-400 tabular-nums">
                    {formatDensity(country.population, country.areaKm2)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5a544c] dark:text-slate-400">
                    {country.unMember ? 'عضو أمم متحدة' : 'إقليم خاص'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
