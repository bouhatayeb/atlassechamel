import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { ContinentId, RestCountryEnrichment, WikiArticle } from '../types/atlas';
import { CONTINENTS_BY_ID } from '../data/continents';
import { formatArea, formatCompactPop, getContinentCountries, getContinentStats } from '../data/countries';
import { fetchArabicEncyclopediaArticle } from '../services/encyclopediaApi';
import { AntarcticaIllustration } from './AntarcticaIllustration';
import { WorldMapCanvas } from './WorldMapCanvas';
import { CountriesDirectory } from './CountriesDirectory';
import { WikiChaptersReader } from './WikiChaptersReader';

interface ContinentViewProps {
  continentId: ContinentId;
  enrichments: Record<string, RestCountryEnrichment>;
  onBackHome: () => void;
  onSelectCountry: (cca3: string) => void;
}

export function ContinentView({
  continentId,
  enrichments,
  onBackHome,
  onSelectCountry,
}: ContinentViewProps) {
  const continent = CONTINENTS_BY_ID[continentId];
  const countries = useMemo(() => getContinentCountries(continentId), [continentId]);
  const stats = useMemo(
    () => getContinentStats(continentId, enrichments),
    [continentId, enrichments],
  );

  const [wikiArticle, setWikiArticle] = useState<WikiArticle | null>(null);
  const [wikiLoading, setWikiLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'countries' | 'encyclopedia'>('countries');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    setHeroImgFailed(false);
    setActiveTab('countries');
    let cancelled = false;
    setWikiLoading(true);
    setWikiArticle(null);

    fetchArabicEncyclopediaArticle(
      [continent.wikiTitle, continent.nameAr],
      `continent:${continent.id}`,
    )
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
  }, [continent.id, continent.nameAr, continent.wikiTitle]);

  return (
    <div className="space-y-12">
      {/* Breadcrumb */}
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
        <span className="text-[#1a1816] dark:text-slate-200 font-medium">{continent.nameAr}</span>
      </nav>

      {/* Hero Split */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-[#e2ddd2] dark:border-slate-800 pb-10">
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[#8c6239] dark:text-amber-400">
              <span>{continent.nameEn}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{continent.areaSharePercent}% من مساحة اليابسة</span>
            </div>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.15] text-[#1a1816] dark:text-slate-50">
              قارة {continent.nameAr}
            </h1>
            <p className="mt-4 text-lg text-[#5a544c] dark:text-slate-300 leading-relaxed max-w-xl">
              {continent.tagline}
            </p>
            <p className="mt-5 text-sm sm:text-base text-[#2d2926] dark:text-slate-300 leading-[1.9] max-w-xl">
              {continent.summary}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('countries')}
              className={`px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'countries'
                  ? 'bg-[#1b3b6f] text-white dark:bg-sky-500 dark:text-[#0e131b]'
                  : 'border border-[#d6cfc2] dark:border-slate-700 text-[#1a1816] dark:text-slate-200 hover:bg-[#f1eee7] dark:hover:bg-slate-800'
              }`}
            >
              دول القارة ({stats.totalEntities})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('encyclopedia')}
              className={`px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'encyclopedia'
                  ? 'bg-[#1b3b6f] text-white dark:bg-sky-500 dark:text-[#0e131b]'
                  : 'border border-[#d6cfc2] dark:border-slate-700 text-[#1a1816] dark:text-slate-200 hover:bg-[#f1eee7] dark:hover:bg-slate-800'
              }`}
            >
              الدراسة الموسوعية الكاملة
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden border border-[#e2ddd2] dark:border-slate-800 min-h-[280px]">
          {continent.image && !heroImgFailed ? (
            <img
              src={continent.image}
              alt={`مشهد طبيعي لقارة ${continent.nameAr}`}
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full object-cover max-h-[420px]"
            />
          ) : (
            <AntarcticaIllustration className="h-full min-h-[280px] w-full" />
          )}
        </div>
      </header>

      {/* Full-Width 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e2ddd2] dark:bg-slate-800 border border-[#e2ddd2] dark:border-slate-800">
        <div className="bg-white dark:bg-[#131b26] p-5">
          <div className="text-xs text-[#766e64] dark:text-slate-400">المساحة الإجمالية</div>
          <div className="mt-1.5 font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
            {formatArea(continent.areaKm2)}
          </div>
        </div>
        <div className="bg-white dark:bg-[#131b26] p-5">
          <div className="text-xs text-[#766e64] dark:text-slate-400">عدد السكان التقريبي</div>
          <div className="mt-1.5 font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
            {formatCompactPop(
              stats.totalPopulation > 0 ? stats.totalPopulation : continent.populationEstimate,
            )}
          </div>
        </div>
        <div className="bg-white dark:bg-[#131b26] p-5">
          <div className="text-xs text-[#766e64] dark:text-slate-400">الدول الأعضاء / الإجمالي</div>
          <div className="mt-1.5 font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
            {stats.unMembers} دولة · {stats.totalEntities} كياناً
          </div>
        </div>
        <div className="bg-white dark:bg-[#131b26] p-5">
          <div className="text-xs text-[#766e64] dark:text-slate-400">أعلى قمة</div>
          <div className="mt-1.5 text-sm font-semibold text-[#1a1816] dark:text-slate-100 leading-snug">
            {continent.highestPeak}
          </div>
        </div>
      </div>

      {/* Interactive Continent Map */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50">
              خريطة قارة {continent.nameAr} التفاعلية
            </h2>
            <p className="mt-1 text-xs text-[#766e64] dark:text-slate-400">
              مرّر المؤشر فوق أي دولة لعرض بياناتها السريعة أو انقر لفتح ملفها الموسوعي الشامل
            </p>
          </div>
          <div className="text-xs text-[#766e64] dark:text-slate-400">
            الأقاليم الفرعية: {continent.subregionsAr.join(' · ')}
          </div>
        </div>
        <WorldMapCanvas
          mode="continent"
          activeContinent={continent.id}
          enrichments={enrichments}
          onSelectCountry={onSelectCountry}
          heightClass="h-[360px] sm:h-[440px]"
        />
      </section>

      {activeTab === 'countries' ? (
        <CountriesDirectory
          countries={countries}
          enrichments={enrichments}
          initialContinent={continent.id}
          onSelectCountry={onSelectCountry}
          title={`جميع دول وأقاليم قارة ${continent.nameAr}`}
          subtitle={`يضم هذا الفهرس جميع الدول ذات السيادة والأقاليم التابعة ضمن قارة ${continent.nameAr} (${stats.totalEntities} كياناً جغرافياً).`}
          hideContinentTabs
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Main Editorial Reading Column */}
          <div className="lg:col-span-8 space-y-10">
            <div className="space-y-8 border-b border-[#e2ddd2] dark:border-slate-800 pb-10 max-w-[72ch]">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50 mb-3">
                  الجغرافيا والتضاريس
                </h2>
                <p className="text-base text-[#282421] dark:text-slate-200 leading-[1.95]">
                  {continent.geographyEssay}
                </p>
              </div>
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50 mb-3">
                  التاريخ والحضارات
                </h2>
                <p className="text-base text-[#282421] dark:text-slate-200 leading-[1.95]">
                  {continent.historyEssay}
                </p>
              </div>
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50 mb-3">
                  الاقتصاد والموارد الطبيعية
                </h2>
                <p className="text-base text-[#282421] dark:text-slate-200 leading-[1.95]">
                  {continent.economyEssay}
                </p>
              </div>
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50 mb-3">
                  الثقافة والتنوع البشري
                </h2>
                <p className="text-base text-[#282421] dark:text-slate-200 leading-[1.95]">
                  {continent.cultureEssay}
                </p>
              </div>
            </div>

            <WikiChaptersReader
              article={wikiArticle}
              loading={wikiLoading}
              subjectLabel={`قارة ${continent.nameAr}`}
            />
          </div>

          {/* Right Archival Sidebar */}
          <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-20">
            <div className="border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] p-6">
              <h3 className="font-serif text-xl font-bold text-[#1a1816] dark:text-slate-50 border-b border-[#e2ddd2] dark:border-slate-800 pb-3">
                بطاقة البيانات القياسية
              </h3>
              <dl className="divide-y divide-[#ebe6dc] dark:divide-slate-800/80 text-sm">
                {[
                  ['أطول نهر', continent.longestRiver],
                  ['أخفض نقطة', continent.lowestPoint],
                  ['أكبر دولة', continent.largestCountry],
                  ['أكبر مدينة', continent.largestCity],
                  ['التنوع اللغوي', continent.languagesCount],
                  ['المناخ العام', continent.climateOverview],
                ].map(([label, value]) => (
                  <div key={label} className="py-3">
                    <dt className="text-xs text-[#766e64] dark:text-slate-400">{label}</dt>
                    <dd className="mt-1 text-[#1a1816] dark:text-slate-200 leading-relaxed">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] p-6">
              <h3 className="font-serif text-xl font-bold text-[#1a1816] dark:text-slate-50 border-b border-[#e2ddd2] dark:border-slate-800 pb-3">
                أبرز المعالم الطبيعية والحضارية
              </h3>
              <ul className="divide-y divide-[#ebe6dc] dark:divide-slate-800/80">
                {continent.landmarks.map((lm) => (
                  <li key={lm.name} className="py-3">
                    <div className="text-sm font-semibold text-[#1a1816] dark:text-slate-100">
                      {lm.name}
                    </div>
                    <div className="text-xs text-[#8c6239] dark:text-amber-400/90 mt-0.5">
                      {lm.location}
                    </div>
                    <div className="text-xs text-[#5a544c] dark:text-slate-400 mt-1 leading-relaxed">
                      {lm.note}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
