import { useMemo, useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import type { CountryRecord, RestCountryEnrichment } from '../types/atlas';
import { CONTINENTS_BY_ID } from '../data/continents';
import {
  COUNTRIES_BY_CCA3,
  formatArea,
  formatCoordinates,
  formatDensity,
  formatNumber,
  mergeCountryEnrichment,
} from '../data/countries';
import { FlagMark } from './FlagMark';

interface CompareViewProps {
  countries: CountryRecord[];
  enrichments: Record<string, RestCountryEnrichment>;
  initialCodes?: string[];
  onBackHome: () => void;
  onSelectCountry: (cca3: string) => void;
}

export function CompareView({
  countries,
  enrichments,
  initialCodes = ['EGY', 'SAU'],
  onBackHome,
  onSelectCountry,
}: CompareViewProps) {
  const [selectedCodes, setSelectedCodes] = useState<string[]>(() => {
    const valid = initialCodes.filter((c) => Boolean(COUNTRIES_BY_CCA3[c])).slice(0, 3);
    if (valid.length === 1) {
      const partner = valid[0] === 'SAU' ? 'EGY' : 'SAU';
      return [valid[0], partner];
    }
    return valid.length > 0 ? valid : ['EGY', 'SAU'];
  });
  const [addCode, setAddCode] = useState('');

  const selectedCountries = useMemo(
    () =>
      selectedCodes
        .map((code) => COUNTRIES_BY_CCA3[code])
        .filter(Boolean)
        .map((c) => mergeCountryEnrichment(c, enrichments[c.cca3])),
    [selectedCodes, enrichments],
  );

  const maxArea = Math.max(1, ...selectedCountries.map((c) => c.areaKm2));
  const maxPop = Math.max(1, ...selectedCountries.map((c) => c.population ?? 0));
  const maxDensity = Math.max(
    1,
    ...selectedCountries.map((c) => (c.population && c.areaKm2 > 0 ? c.population / c.areaKm2 : 0)),
  );

  const handleAdd = (code: string) => {
    if (!code || selectedCodes.includes(code) || selectedCodes.length >= 3) return;
    setSelectedCodes((prev) => [...prev, code]);
    setAddCode('');
  };

  const handleReplace = (index: number, code: string) => {
    if (!code) return;
    setSelectedCodes((prev) => {
      const next = [...prev];
      next[index] = code;
      return Array.from(new Set(next));
    });
  };

  const handleRemove = (code: string) => {
    if (selectedCodes.length <= 1) return;
    setSelectedCodes((prev) => prev.filter((c) => c !== code));
  };

  const sortedOptions = useMemo(
    () => [...countries].sort((a, b) => a.nameAr.localeCompare(b.nameAr, 'ar')),
    [countries],
  );

  return (
    <div className="space-y-10">
      <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-xs text-[#766e64] dark:text-slate-400">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1 hover:text-[#1b3b6f] dark:hover:text-sky-400 transition-colors"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>الأطلس الرئيسي</span>
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#1a1816] dark:text-slate-200 font-medium">مقارنة الدول</span>
      </nav>

      <header className="border-b border-[#e2ddd2] dark:border-slate-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1a1816] dark:text-slate-50">
            مقارنة الدول جنباً إلى جنب
          </h1>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#5a544c] dark:text-slate-400">
            اختر حتى ثلاث دول من أي قارة لمقارنة المساحة والسكان والكثافة والحدود والعملات واللغات والسمات الدولية بدقة.
          </p>
        </div>

        {selectedCodes.length < 3 && (
          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="إضافة دولة للمقارنة"
              value={addCode}
              onChange={(e) => handleAdd(e.target.value)}
              className="border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#131b26] px-3 py-2 text-xs text-[#1a1816] dark:text-slate-100 focus:border-[#1b3b6f] focus:outline-none"
            >
              <option value="">إضافة دولة ثالثة للمقارنة...</option>
              {sortedOptions
                .filter((o) => !selectedCodes.includes(o.cca3))
                .map((opt) => (
                  <option key={opt.cca3} value={opt.cca3}>
                    {opt.nameAr}
                  </option>
                ))}
            </select>
            <span className="inline-flex h-8 w-8 items-center justify-center border border-[#d6cfc2] dark:border-slate-700 text-[#5a544c] dark:text-slate-400">
              <Plus className="h-4 w-4" />
            </span>
          </div>
        )}
      </header>

      {/* Proportional Visual Bars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-[#e2ddd2] dark:border-slate-800 pb-10">
        <MetricBarCard
          title="مقارنة المساحة الكلية"
          items={selectedCountries.map((c) => ({
            code: c.cca3,
            name: c.nameAr,
            valueLabel: formatArea(c.areaKm2),
            ratio: (c.areaKm2 / maxArea) * 100,
          }))}
        />
        <MetricBarCard
          title="مقارنة عدد السكان"
          items={selectedCountries.map((c) => ({
            code: c.cca3,
            name: c.nameAr,
            valueLabel: c.population ? formatNumber(c.population) : 'غير متاح',
            ratio: ((c.population ?? 0) / maxPop) * 100,
          }))}
        />
        <MetricBarCard
          title="مقارنة الكثافة السكانية"
          items={selectedCountries.map((c) => {
            const dens = c.population && c.areaKm2 > 0 ? c.population / c.areaKm2 : 0;
            return {
              code: c.cca3,
              name: c.nameAr,
              valueLabel: formatDensity(c.population, c.areaKm2),
              ratio: (dens / maxDensity) * 100,
            };
          })}
        />
      </section>

      {/* Full Side-by-Side Comparison Table */}
      <div className="overflow-x-auto border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26]">
        <table className="w-full min-w-[680px] text-right text-sm">
          <thead className="border-b border-[#e2ddd2] dark:border-slate-800 bg-[#f1eee7] dark:bg-[#182230]">
            <tr>
              <th className="w-44 px-4 py-4 text-xs font-medium text-[#5a544c] dark:text-slate-300 align-top">
                المعيار
              </th>
              {selectedCountries.map((country, idx) => (
                <th key={country.cca3} className="px-4 py-4 align-top">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FlagMark country={country} size="md" />
                      <button
                        type="button"
                        onClick={() => onSelectCountry(country.cca3)}
                        className="font-serif text-lg font-bold text-[#1a1816] dark:text-slate-50 hover:text-[#1b3b6f] dark:hover:text-sky-400 text-right truncate"
                      >
                        {country.nameAr}
                      </button>
                    </div>
                    {selectedCountries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemove(country.cca3)}
                        className="p-1 text-[#766e64] dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400"
                        aria-label={`إزالة ${country.nameAr}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <select
                    aria-label={`تغيير الدولة رقم ${idx + 1}`}
                    value={country.cca3}
                    onChange={(e) => handleReplace(idx, e.target.value)}
                    className="mt-2.5 w-full border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#0e131b] px-2 py-1 text-xs font-normal text-[#1a1816] dark:text-slate-200 focus:outline-none"
                  >
                    {sortedOptions.map((opt) => (
                      <option key={opt.cca3} value={opt.cca3}>
                        {opt.nameAr}
                      </option>
                    ))}
                  </select>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ebe6dc] dark:divide-slate-800/80 text-xs sm:text-sm">
            <CompareRow
              label="الاسم الرسمي"
              values={selectedCountries.map((c) => c.officialNameAr)}
            />
            <CompareRow
              label="القارة والإقليم"
              values={selectedCountries.map(
                (c) => `${CONTINENTS_BY_ID[c.continentId].nameAr} · ${c.subregionAr}`,
              )}
            />
            <CompareRow
              label="العاصمة"
              values={selectedCountries.map((c) => c.capitalAr.join('، ') || '—')}
            />
            <CompareRow
              label="المساحة"
              values={selectedCountries.map((c) => formatArea(c.areaKm2))}
              tabular
            />
            <CompareRow
              label="السكان"
              values={selectedCountries.map((c) => (c.population ? formatNumber(c.population) : '—'))}
              tabular
            />
            <CompareRow
              label="الكثافة السكانية"
              values={selectedCountries.map((c) => formatDensity(c.population, c.areaKm2))}
              tabular
            />
            <CompareRow
              label="الإحداثيات"
              values={selectedCountries.map((c) => formatCoordinates(c.latlng))}
              tabular
            />
            <CompareRow
              label="الطبيعة الساحلية"
              values={selectedCountries.map((c) =>
                c.landlocked ? 'حبيسة (غير ساحلية)' : c.borders.length === 0 ? 'جزيرة / أرخبيل' : 'ساحلية',
              )}
            />
            <CompareRow
              label="عدد الدول المجاورة"
              values={selectedCountries.map((c) =>
                c.borders.length === 0 ? '0 (لا حدود برية)' : `${c.borders.length} دول`,
              )}
              tabular
            />
            <CompareRow
              label="اللغات"
              values={selectedCountries.map(
                (c) => c.languages.map((l) => l.nameAr).join('، ') || '—',
              )}
            />
            <CompareRow
              label="العملة"
              values={selectedCountries.map(
                (c) => c.currencies.map((cur) => `${cur.nameAr} (${cur.code})`).join('، ') || '—',
              )}
            />
            <CompareRow
              label="عضوية الأمم المتحدة"
              values={selectedCountries.map((c) => (c.unMember ? 'عضو كامل' : 'غير عضو / إقليم خاص'))}
            />
            <CompareRow
              label="معامل جيني"
              values={selectedCountries.map((c) =>
                c.gini ? `${c.gini.value} (${c.gini.year})` : '—',
              )}
              tabular
            />
            <CompareRow
              label="جهة القيادة"
              values={selectedCountries.map((c) =>
                c.drivingSide === 'right' ? 'اليمين' : c.drivingSide === 'left' ? 'اليسار' : '—',
              )}
            />
            <CompareRow
              label="رمز الاتصال الدولي"
              values={selectedCountries.map((c) => c.callingCode)}
              ltr
              tabular
            />
            <CompareRow
              label="النطاق الوطني"
              values={selectedCountries.map((c) => c.tld.join('، ') || '—')}
              ltr
            />
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MetricBarCard({
  title,
  items,
}: {
  title: string;
  items: Array<{ code: string; name: string; valueLabel: string; ratio: number }>;
}) {
  return (
    <div className="border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] p-5 space-y-4">
      <h2 className="font-serif text-lg font-bold text-[#1a1816] dark:text-slate-50">{title}</h2>
      <div className="space-y-3.5">
        {items.map((item) => (
          <div key={item.code}>
            <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
              <span className="font-medium text-[#1a1816] dark:text-slate-200 truncate">
                {item.name}
              </span>
              <span className="text-[#5a544c] dark:text-slate-400 tabular-nums shrink-0">
                {item.valueLabel}
              </span>
            </div>
            <div className="h-2 w-full bg-[#f1eee7] dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#1b3b6f] dark:bg-sky-400 transition-[width] duration-300"
                style={{ width: `${Math.max(item.ratio, item.ratio > 0 ? 3 : 0)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CompareRow({
  label,
  values,
  ltr,
  tabular,
}: {
  label: string;
  values: string[];
  ltr?: boolean;
  tabular?: boolean;
}) {
  return (
    <tr className="hover:bg-[#faf9f6] dark:hover:bg-[#182230]/50 transition-colors">
      <td className="px-4 py-3 text-xs font-medium text-[#766e64] dark:text-slate-400">{label}</td>
      {values.map((v, i) => (
        <td
          key={i}
          dir={ltr ? 'ltr' : undefined}
          className={`px-4 py-3 text-[#1a1816] dark:text-slate-100 leading-relaxed ${
            ltr ? 'text-right' : ''
          } ${tabular ? 'tabular-nums' : ''}`}
        >
          {v}
        </td>
      ))}
    </tr>
  );
}
