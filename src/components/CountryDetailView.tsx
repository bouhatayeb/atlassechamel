import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Scale, Share2 } from 'lucide-react';
import type { ContinentId, CountryRecord, RestCountryEnrichment, WikiArticle } from '../types/atlas';
import { CONTINENTS_BY_ID } from '../data/continents';
import { UN_GROUP_AR, WEEKDAY_AR } from '../data/arabicTranslations';
import {
  ALL_COUNTRIES,
  COUNTRIES_BY_CCA3,
  WIKI_TITLE_OVERRIDES,
  buildCountryAnalyticalNotes,
  formatArea,
  formatCoordinates,
  formatDensity,
  formatNumber,
  mergeCountryEnrichment,
} from '../data/countries';
import {
  fetchArabicEncyclopediaArticle,
  getWikiCandidatesForCountry,
} from '../services/encyclopediaApi';
import { FlagMark } from './FlagMark';
import { WorldMapCanvas } from './WorldMapCanvas';
import { WikiChaptersReader } from './WikiChaptersReader';

interface CountryDetailViewProps {
  cca3: string;
  enrichments: Record<string, RestCountryEnrichment>;
  onBackHome: () => void;
  onSelectContinent: (continentId: ContinentId) => void;
  onSelectCountry: (cca3: string) => void;
  onCompareCountry: (cca3: string) => void;
}

export function CountryDetailView({
  cca3,
  enrichments,
  onBackHome,
  onSelectContinent,
  onSelectCountry,
  onCompareCountry,
}: CountryDetailViewProps) {
  const baseCountry = COUNTRIES_BY_CCA3[cca3];
  const country = useMemo(
    () => (baseCountry ? mergeCountryEnrichment(baseCountry, enrichments[baseCountry.cca3]) : undefined),
    [baseCountry, enrichments],
  );

  const [wikiArticle, setWikiArticle] = useState<WikiArticle | null>(null);
  const [wikiLoading, setWikiLoading] = useState(true);
  const [coatFailed, setCoatFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    setCoatFailed(false);
    setCopied(false);
    if (!baseCountry) return;

    let cancelled = false;
    setWikiLoading(true);
    setWikiArticle(null);

    const candidates = getWikiCandidatesForCountry(
      baseCountry.nameAr,
      baseCountry.officialNameAr,
      WIKI_TITLE_OVERRIDES[baseCountry.cca3],
    );

    fetchArabicEncyclopediaArticle(candidates, `country:${baseCountry.cca3}`)
      .then((res) => {
        if (!cancelled) {
          setWikiArticle(res);
          setWikiLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setWikiLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [baseCountry]);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!country) {
    return (
      <div className="py-20 text-center">
        <h2 className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-100">
          لم يتم العثور على الدولة المطلوبة
        </h2>
        <button
          type="button"
          onClick={onBackHome}
          className="mt-4 px-5 py-2.5 text-sm font-medium bg-[#1b3b6f] text-white"
        >
          العودة إلى الأطلس الرئيسي
        </button>
      </div>
    );
  }

  const continent = CONTINENTS_BY_ID[country.continentId];
  const analyticalNotes = buildCountryAnalyticalNotes(country, continent.nameAr);

  const neighborCountries: CountryRecord[] = country.borders
    .map((code) => COUNTRIES_BY_CCA3[code])
    .filter(Boolean)
    .map((c) => mergeCountryEnrichment(c, enrichments[c.cca3]));

  const subregionPeers: CountryRecord[] = ALL_COUNTRIES.filter(
    (c) => c.subregionEn === country.subregionEn && c.cca3 !== country.cca3,
  )
    .slice(0, 8)
    .map((c) => mergeCountryEnrichment(c, enrichments[c.cca3]));

  const handleCopySummary = async () => {
    const text = `${country.nameAr} (${country.officialNameAr}) — العاصمة: ${country.capitalAr.join('، ') || 'غير محددة'} | المساحة: ${formatArea(country.areaKm2)} | السكان: ${country.population ? formatNumber(country.population) : 'غير متوفر'}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const coatSrc = !coatFailed ? country.coatOfArmsSvg || country.coatOfArmsPng : undefined;

  return (
    <div className="space-y-10">
      {/* Subtle top reading progress indicator */}
      <div
        className="fixed top-0 right-0 left-0 z-40 h-[2px] bg-transparent pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[#1b3b6f] dark:bg-sky-400 transition-[width] duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Breadcrumb */}
      <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-2 text-xs text-[#766e64] dark:text-slate-400">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1 hover:text-[#1b3b6f] dark:hover:text-sky-400 transition-colors"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>الأطلس الرئيسي</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => onSelectContinent(continent.id)}
          className="hover:text-[#1b3b6f] dark:hover:text-sky-400 transition-colors"
        >
          {continent.nameAr}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#1a1816] dark:text-slate-200 font-medium">{country.nameAr}</span>
      </nav>

      {/* Country Editorial Masthead */}
      <header className="border-b border-[#e2ddd2] dark:border-slate-800 pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <FlagMark country={country} size="xl" />
              {coatSrc && (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] p-1.5">
                  <img
                    src={coatSrc}
                    alt={`شعار النبالة الرسمي لـ ${country.nameAr}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() => setCoatFailed(true)}
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#8c6239] dark:text-amber-400 font-medium">
                <span>قارة {continent.nameAr}</span>
                <span aria-hidden="true">·</span>
                <span>{country.subregionAr}</span>
                <span aria-hidden="true">·</span>
                <span>{country.unMember ? 'دولة عضو في الأمم المتحدة' : country.independent ? 'دولة مستقلة' : 'إقليم ذو وضع خاص'}</span>
              </div>
              <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold leading-[1.15] text-[#1a1816] dark:text-slate-50">
                {country.nameAr}
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#5a544c] dark:text-slate-300">
                <span>{country.officialNameAr}</span>
                <span className="mx-2 text-[#c8c0b3] dark:text-slate-600" aria-hidden="true">/</span>
                <span dir="ltr" className="inline-block text-[#766e64] dark:text-slate-400">
                  {country.officialNameEn}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onCompareCountry(country.cca3)}
              className="inline-flex items-center gap-2 border border-[#1b3b6f] dark:border-sky-400 px-4 py-2 text-xs font-medium text-[#1b3b6f] dark:text-sky-300 hover:bg-[#1b3b6f] hover:text-white dark:hover:bg-sky-400 dark:hover:text-[#0e131b] transition-colors whitespace-nowrap shrink-0"
            >
              <Scale className="h-4 w-4" />
              <span>قارن بدولة أخرى</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-2 border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#131b26] px-4 py-2 text-xs font-medium text-[#1a1816] dark:text-slate-200 hover:bg-[#f1eee7] dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Share2 className="h-4 w-4" />}
              <span>{copied ? 'تم نسخ البطاقة' : 'نسخ البطاقة المختصرة'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 4-Column Precision KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e2ddd2] dark:bg-slate-800 border border-[#e2ddd2] dark:border-slate-800">
        <div className="bg-white dark:bg-[#131b26] p-5">
          <div className="text-xs text-[#766e64] dark:text-slate-400">العاصمة</div>
          <div className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#1a1816] dark:text-slate-50 leading-snug">
            {country.capitalAr.length > 0 ? country.capitalAr.join('، ') : 'غير محددة'}
          </div>
        </div>
        <div className="bg-white dark:bg-[#131b26] p-5">
          <div className="text-xs text-[#766e64] dark:text-slate-400">المساحة الإجمالية</div>
          <div className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
            {formatArea(country.areaKm2)}
          </div>
        </div>
        <div className="bg-white dark:bg-[#131b26] p-5">
          <div className="text-xs text-[#766e64] dark:text-slate-400">عدد السكان</div>
          <div className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
            {country.population ? formatNumber(country.population) : 'قيد التحديث'}
          </div>
        </div>
        <div className="bg-white dark:bg-[#131b26] p-5">
          <div className="text-xs text-[#766e64] dark:text-slate-400">الكثافة السكانية</div>
          <div className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
            {formatDensity(country.population, country.areaKm2)}
          </div>
        </div>
      </div>

      {/* Asymmetric Museum Reading Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Main Reading Column (70%) */}
        <div className="lg:col-span-8 space-y-12 min-w-0">
          {/* Structured Immediate Analytical Briefing */}
          <section className="space-y-6 border-b border-[#e2ddd2] dark:border-slate-800 pb-10">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1a1816] dark:text-slate-50">
              ملخص مرجعي شامل
            </h2>
            <div className="space-y-6 max-w-[72ch]">
              {analyticalNotes.map((note) => (
                <div key={note.title}>
                  <h3 className="font-serif text-xl font-bold text-[#1b3b6f] dark:text-sky-300 mb-2">
                    {note.title}
                  </h3>
                  <p className="text-base text-[#282421] dark:text-slate-200 leading-[1.95]">
                    {note.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Full Deep Arabic Wikipedia Article with All Chapters */}
          <WikiChaptersReader
            article={wikiArticle}
            loading={wikiLoading}
            subjectLabel={country.nameAr}
          />

          {/* Neighboring Countries */}
          {neighborCountries.length > 0 && (
            <section className="border-t border-[#e2ddd2] dark:border-slate-800 pt-8 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50">
                  الدول الحدودية المجاورة ({neighborCountries.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-px bg-[#e2ddd2] dark:bg-slate-800 border border-[#e2ddd2] dark:border-slate-800">
                {neighborCountries.map((nc) => (
                  <button
                    key={nc.cca3}
                    type="button"
                    onClick={() => onSelectCountry(nc.cca3)}
                    className="group flex items-center justify-between gap-3 bg-white dark:bg-[#131b26] p-3.5 text-right hover:bg-[#f6f3ed] dark:hover:bg-[#1a2434] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FlagMark country={nc} size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#1a1816] dark:text-slate-100 group-hover:text-[#1b3b6f] dark:group-hover:text-sky-300">
                          {nc.nameAr}
                        </div>
                        <div className="truncate text-xs text-[#766e64] dark:text-slate-400 tabular-nums">
                          {nc.capitalAr[0] || formatArea(nc.areaKm2)}
                        </div>
                      </div>
                    </div>
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#766e64] dark:text-slate-500" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Related Countries in Same Subregion */}
          {subregionPeers.length > 0 && (
            <section className="border-t border-[#e2ddd2] dark:border-slate-800 pt-8 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50">
                  دول أخرى في إقليم {country.subregionAr}
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectContinent(continent.id)}
                  className="text-xs font-medium text-[#1b3b6f] dark:text-sky-400 hover:underline"
                >
                  عرض جميع دول {continent.nameAr}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {subregionPeers.map((peer) => (
                  <button
                    key={peer.cca3}
                    type="button"
                    onClick={() => onSelectCountry(peer.cca3)}
                    className="group flex flex-col gap-2 border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] p-3 text-right hover:border-[#1b3b6f] dark:hover:border-sky-400 transition-colors"
                  >
                    <FlagMark country={peer} size="sm" />
                    <div className="truncate text-sm font-medium text-[#1a1816] dark:text-slate-100 group-hover:text-[#1b3b6f] dark:group-hover:text-sky-300">
                      {peer.nameAr}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Archival Metadata Sidebar (30%) */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          {/* Interactive Locator Map */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-[#766e64] dark:text-slate-400">
              الموقع الجغرافي والحدود المباشرة
            </div>
            <WorldMapCanvas
              mode="country"
              highlightCca3={country.cca3}
              neighborCca3s={country.borders}
              enrichments={enrichments}
              onSelectCountry={onSelectCountry}
              heightClass="h-[240px]"
            />
            <div className="flex items-center justify-between text-[11px] text-[#766e64] dark:text-slate-400 tabular-nums">
              <span>{formatCoordinates(country.latlng)}</span>
              {country.googleMapsUrl && (
                <a
                  href={country.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#1b3b6f] dark:text-sky-400 hover:underline"
                >
                  <span>خريطة تفصيلية</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {/* Chapter Index (Table of Contents) */}
          {wikiArticle && wikiArticle.sections.length > 0 && (
            <div className="border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] p-5">
              <h3 className="font-serif text-lg font-bold text-[#1a1816] dark:text-slate-50 border-b border-[#e2ddd2] dark:border-slate-800 pb-2.5">
                فهرس الفصول الموسوعية
              </h3>
              <ol className="mt-3 space-y-1.5 max-h-[260px] overflow-y-auto text-xs">
                {wikiArticle.sections.map((sec, i) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="flex items-baseline gap-2.5 py-1 text-[#5a544c] dark:text-slate-300 hover:text-[#1b3b6f] dark:hover:text-sky-400 transition-colors"
                    >
                      <span className="text-[#8c6239] dark:text-amber-400 tabular-nums w-4 shrink-0">
                        {i + 1}.
                      </span>
                      <span className="leading-snug">{sec.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Exhaustive Accession Fact Table */}
          <div className="border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] p-5">
            <h3 className="font-serif text-lg font-bold text-[#1a1816] dark:text-slate-50 border-b border-[#e2ddd2] dark:border-slate-800 pb-2.5">
              بطاقة البيانات الدقيقة
            </h3>
            <dl className="divide-y divide-[#ebe6dc] dark:divide-slate-800/80 text-xs">
              <FactRow label="الاسم الرسمي" value={country.officialNameAr} />
              <FactRow
                label="القارة والإقليم"
                value={`${continent.nameAr} · ${country.subregionAr}`}
              />
              <FactRow
                label="الطبيعة الجغرافية"
                value={
                  country.landlocked
                    ? 'دولة حبيسة (غير ساحلية)'
                    : country.borders.length === 0
                      ? 'دولة جزيرة / أرخبيل بحري'
                      : 'دولة ذات منفذ ساحلي'
                }
              />
              <FactRow
                label="اللغات"
                value={
                  country.languages.length > 0
                    ? country.languages.map((l) => l.nameAr).join('، ')
                    : '—'
                }
              />
              <FactRow
                label="العملة"
                value={
                  country.currencies.length > 0
                    ? country.currencies
                        .map((c) => `${c.nameAr} (${c.code}${c.symbol ? ` ${c.symbol}` : ''})`)
                        .join('، ')
                    : '—'
                }
              />
              <FactRow
                label="عضوية الأمم المتحدة"
                value={country.unMember ? 'عضو كامل العضوية' : 'غير عضو / إقليم خاص'}
              />
              {country.unRegionalGroup && (
                <FactRow
                  label="المجموعة الإقليمية"
                  value={UN_GROUP_AR[country.unRegionalGroup] || country.unRegionalGroup}
                />
              )}
              <FactRow label="رمز الاتصال الدولي" value={country.callingCode} ltr tabular />
              <FactRow
                label="نطاق الإنترنت الوطني"
                value={country.tld.join('، ') || '—'}
                ltr
              />
              {country.timezones && country.timezones.length > 0 && (
                <FactRow
                  label="المناطق الزمنية"
                  value={country.timezones.slice(0, 4).join('، ')}
                  ltr
                  tabular
                />
              )}
              {country.drivingSide && (
                <FactRow
                  label="جهة قيادة المركبات"
                  value={country.drivingSide === 'right' ? 'اليمين' : 'اليسار'}
                />
              )}
              {country.startOfWeek && (
                <FactRow
                  label="بداية الأسبوع"
                  value={WEEKDAY_AR[country.startOfWeek] || country.startOfWeek}
                />
              )}
              {country.gini && (
                <FactRow
                  label="معامل جيني (عدالة الدخل)"
                  value={`${country.gini.value} (${country.gini.year})`}
                  tabular
                />
              )}
              {country.postalFormat && (
                <FactRow label="صيغة الرمز البريدي" value={country.postalFormat} ltr />
              )}
              <FactRow
                label="رموز ISO الدولية"
                value={`${country.cca2} · ${country.cca3} · ${country.ccn3 || '—'}`}
                ltr
                tabular
              />
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}

function FactRow({
  label,
  value,
  ltr,
  tabular,
}: {
  label: string;
  value: string;
  ltr?: boolean;
  tabular?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-[#766e64] dark:text-slate-400 shrink-0">{label}</dt>
      <dd
        dir={ltr ? 'ltr' : undefined}
        className={`text-left font-medium text-[#1a1816] dark:text-slate-100 leading-snug ${
          tabular ? 'tabular-nums' : ''
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
