import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Moon, Search, Sun } from 'lucide-react';
import type { AppView, ContinentId, RestCountryEnrichment } from './types/atlas';
import { CONTINENTS } from './data/continents';
import {
  ALL_COUNTRIES,
  formatArea,
  formatCompactPop,
  getContinentCountries,
  getContinentStats,
  mergeCountryEnrichment,
} from './data/countries';
import { fetchAllCountryEnrichments } from './services/encyclopediaApi';
import { WorldMapCanvas } from './components/WorldMapCanvas';
import { AntarcticaIllustration } from './components/AntarcticaIllustration';
import { SearchModal } from './components/SearchModal';
import { ContinentView } from './components/ContinentView';
import { CountriesDirectory } from './components/CountriesDirectory';
import { CountryDetailView } from './components/CountryDetailView';
import { CompareView } from './components/CompareView';
import { FlagMark } from './components/FlagMark';

const HERO_GLOBE_IMG = '/src/assets/images/atlas_hero_globe_1797798105949.jpg';

const FEATURED_COUNTRIES_CODES = ['EGY', 'SAU', 'JPN', 'FRA', 'BRA', 'AUS', 'MAR', 'IND'];

export function App() {
  const [view, setView] = useState<AppView>({ type: 'home' });
  const [searchOpen, setSearchOpen] = useState(false);
  const [enrichments, setEnrichments] = useState<Record<string, RestCountryEnrichment>>({});
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [continentImgFailed, setContinentImgFailed] = useState<Record<string, boolean>>({});
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('atlas_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('atlas_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  // Fetch live population, SVG flags, coats of arms, Gini, timezones, driving side
  useEffect(() => {
    let active = true;
    fetchAllCountryEnrichments()
      .then((data) => {
        if (active) setEnrichments(data);
      })
      .catch(() => {
        // Offline / fallback works seamlessly with bundled world-countries data
      });
    return () => {
      active = false;
    };
  }, []);

  // Keyboard shortcut Cmd/Ctrl+K or '/' to open instant search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === '/' && !isInput && !searchOpen) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen]);

  const navigate = (next: AppView) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalUnMembers = useMemo(
    () => ALL_COUNTRIES.filter((c) => c.unMember).length,
    [],
  );

  const totalWorldPop = useMemo(() => {
    const sum = Object.values(enrichments).reduce((acc, item) => acc + (item.population ?? 0), 0);
    return sum > 0 ? sum : 8_160_000_000;
  }, [enrichments]);

  const featuredCountries = useMemo(
    () =>
      FEATURED_COUNTRIES_CODES.map((code) => ALL_COUNTRIES.find((c) => c.cca3 === code))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => mergeCountryEnrichment(c, enrichments[c.cca3])),
    [enrichments],
  );

  const scrollToContinents = () => {
    if (view.type !== 'home') {
      navigate({ type: 'home' });
      setTimeout(() => {
        document.getElementById('continents-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById('continents-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#1a1816] dark:bg-[#0e131b] dark:text-[#eef1f5] transition-colors duration-200 flex flex-col">
      {/* Strict 3-Zone Editorial Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#e2ddd2] dark:border-slate-800 bg-[#faf9f6]/95 dark:bg-[#0e131b]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8 h-16">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate({ type: 'home' })}
            className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#1a1816] dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            الأطلس العالمي
          </button>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5a544c] dark:text-slate-300">
            <button
              type="button"
              onClick={() => navigate({ type: 'home' })}
              className={`hover:text-[#1a1816] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view.type === 'home' ? 'text-[#1b3b6f] dark:text-sky-400 border-b border-[#1b3b6f] dark:border-sky-400' : ''
              }`}
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={scrollToContinents}
              className={`hover:text-[#1a1816] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view.type === 'continent' ? 'text-[#1b3b6f] dark:text-sky-400 border-b border-[#1b3b6f] dark:border-sky-400' : ''
              }`}
            >
              القارات
            </button>
            <button
              type="button"
              onClick={() => navigate({ type: 'countries', continentFilter: 'all' })}
              className={`hover:text-[#1a1816] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view.type === 'countries' ? 'text-[#1b3b6f] dark:text-sky-400 border-b border-[#1b3b6f] dark:border-sky-400' : ''
              }`}
            >
              دليل الدول
            </button>
            <button
              type="button"
              onClick={() => navigate({ type: 'compare' })}
              className={`hover:text-[#1a1816] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view.type === 'compare' ? 'text-[#1b3b6f] dark:text-sky-400 border-b border-[#1b3b6f] dark:border-sky-400' : ''
              }`}
            >
              مقارنة
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 bg-[#1b3b6f] dark:bg-sky-500 px-4 py-2 text-xs font-medium text-white dark:text-[#0e131b] hover:bg-[#142c54] dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5" />
              <span>بحث سريع</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 sm:px-8 py-8 sm:py-12">
        {view.type === 'home' && (
          <div className="space-y-16 sm:space-y-20">
            {/* Editorial Split Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-2">
                <div>
                  <div className="text-xs font-medium text-[#8c6239] dark:text-amber-400">
                    <span>موسوعة جغرافية وحضارية</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>قارات العالم السبع</span>
                  </div>
                  <h1 className="mt-4 font-serif text-4xl sm:text-5xl lg:text-[3.75rem] font-bold leading-[1.15] text-[#1a1816] dark:text-slate-50">
                    العالم كاملاً في أطلس واحد معمق
                  </h1>
                  <p className="mt-5 max-w-xl text-base sm:text-lg text-[#5a544c] dark:text-slate-300 leading-[1.85]">
                    تصفح قارات الأرض السبع، واستعرض جميع دول العالم وأقاليمه بمعلومات جغرافية وديموغرافية واقتصادية وتاريخية دقيقة، ومقالات موسوعية مفصلة تشرح كل كبيرة وصغيرة.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={scrollToContinents}
                    className="bg-[#1b3b6f] dark:bg-sky-500 px-6 py-3 text-sm font-medium text-white dark:text-[#0e131b] hover:bg-[#142c54] dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    تصفح القارات السبع
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'countries', continentFilter: 'all' })}
                    className="border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#131b26] px-6 py-3 text-sm font-medium text-[#1a1816] dark:text-slate-200 hover:bg-[#f1eee7] dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    دليل جميع الدول ({ALL_COUNTRIES.length})
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 overflow-hidden border border-[#e2ddd2] dark:border-slate-800 bg-[#ebe6dc] dark:bg-slate-900 min-h-[280px]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_GLOBE_IMG}
                    alt="مجسم كرة أرضية كلاسيكي من اللازورد والبرونز في مكتبة الأطلس"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover max-h-[440px]"
                  />
                ) : (
                  <AntarcticaIllustration className="h-full w-full min-h-[280px]" />
                )}
              </div>
            </section>

            {/* Full-Width 4-Column KPI Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e2ddd2] dark:bg-slate-800 border border-[#e2ddd2] dark:border-slate-800">
              <div className="bg-white dark:bg-[#131b26] p-6">
                <div className="text-xs text-[#766e64] dark:text-slate-400">قارات العالم</div>
                <div className="mt-1.5 font-serif text-3xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
                  7 قارات
                </div>
              </div>
              <div className="bg-white dark:bg-[#131b26] p-6">
                <div className="text-xs text-[#766e64] dark:text-slate-400">إجمالي الدول والأقاليم</div>
                <div className="mt-1.5 font-serif text-3xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
                  {ALL_COUNTRIES.length} كياناً
                </div>
              </div>
              <div className="bg-white dark:bg-[#131b26] p-6">
                <div className="text-xs text-[#766e64] dark:text-slate-400">الدول الأعضاء في الأمم المتحدة</div>
                <div className="mt-1.5 font-serif text-3xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
                  {totalUnMembers} دولة
                </div>
              </div>
              <div className="bg-white dark:bg-[#131b26] p-6">
                <div className="text-xs text-[#766e64] dark:text-slate-400">سكان الأرض تقريباً</div>
                <div className="mt-1.5 font-serif text-3xl font-bold text-[#1a1816] dark:text-slate-50 tabular-nums">
                  {formatCompactPop(totalWorldPop)}
                </div>
              </div>
            </section>

            {/* Interactive World Map Section */}
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#e2ddd2] dark:border-slate-800 pb-4">
                <div>
                  <h2 className="font-serif text-3xl font-bold text-[#1a1816] dark:text-slate-50">
                    خريطة العالم التفاعلية
                  </h2>
                  <p className="mt-1 text-sm text-[#5a544c] dark:text-slate-400">
                    استكشف حدود جميع الدول والقارات مباشرة على الخريطة؛ انقر على أي دولة لفتح ملفها الموسوعي الشامل.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ type: 'compare' })}
                  className="text-xs font-medium text-[#1b3b6f] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  مقارنة دولتين أو ثلاث دول
                </button>
              </div>
              <WorldMapCanvas
                mode="world"
                enrichments={enrichments}
                onSelectCountry={(cca3) => navigate({ type: 'country', cca3 })}
                heightClass="h-[340px] sm:h-[480px]"
              />
            </section>

            {/* All 7 Continents Editorial Grid */}
            <section id="continents-section" className="scroll-mt-24 space-y-6">
              <div className="border-b border-[#e2ddd2] dark:border-slate-800 pb-4">
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#1a1816] dark:text-slate-50">
                  قارات العالم السبع
                </h2>
                <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#5a544c] dark:text-slate-400">
                  اختر أي قارة لتصفح خريطتها التفصيلية ودراستها الموسوعية وفهرس جميع دولها وأقاليمها بالكامل.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {CONTINENTS.map((cont, idx) => {
                  const stats = getContinentStats(cont.id, enrichments);
                  const previewCountries = getContinentCountries(cont.id)
                    .slice(0, 4)
                    .map((c) => c.nameAr)
                    .join('، ');
                  const isWide = idx === 0; // Lead salience tier for Asia
                  const imgBroken = continentImgFailed[cont.id];

                  return (
                    <button
                      key={cont.id}
                      type="button"
                      onClick={() => navigate({ type: 'continent', continentId: cont.id })}
                      className={`group flex flex-col overflow-hidden border border-[#e2ddd2] dark:border-slate-800 bg-white dark:bg-[#131b26] text-right hover:border-[#1b3b6f] dark:hover:border-sky-400 transition-colors ${
                        isWide ? 'md:col-span-2 lg:col-span-2' : ''
                      }`}
                    >
                      <div className={`relative overflow-hidden w-full ${isWide ? 'h-60 sm:h-72' : 'h-48'}`}>
                        {cont.image && !imgBroken ? (
                          <img
                            src={cont.image}
                            alt={`مشهد طبيعي لقارة ${cont.nameAr}`}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() =>
                              setContinentImgFailed((prev) => ({ ...prev, [cont.id]: true }))
                            }
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <AntarcticaIllustration className="h-full w-full" />
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#766e64] dark:text-slate-400 tabular-nums">
                            <span>{cont.nameEn}</span>
                            <span aria-hidden="true">·</span>
                            <span>{stats.totalEntities} دولة وإقليم</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatArea(cont.areaKm2)}</span>
                          </div>
                          <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-[#1a1816] dark:text-slate-50 group-hover:text-[#1b3b6f] dark:group-hover:text-sky-300 transition-colors">
                            {cont.nameAr}
                          </h3>
                          <p className="mt-2 text-sm text-[#5a544c] dark:text-slate-300 leading-relaxed">
                            {cont.tagline}
                          </p>
                          <p className="mt-3 text-xs text-[#766e64] dark:text-slate-400">
                            من دولها: {previewCountries}...
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-[#ebe6dc] dark:border-slate-800 pt-3.5 text-xs font-medium text-[#1b3b6f] dark:text-sky-400">
                          <span>استكشف القارة وجميع دولها</span>
                          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Featured Country Deep Monographs */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#e2ddd2] dark:border-slate-800 pb-4">
                <div>
                  <h2 className="font-serif text-3xl font-bold text-[#1a1816] dark:text-slate-50">
                    ملفات دول مختارة للقراءة المعمقة
                  </h2>
                  <p className="mt-1 text-sm text-[#5a544c] dark:text-slate-400">
                    نماذج من المقالات التفصيلية التي تتناول الجغرافيا والتاريخ والاقتصاد والثقافة لكل دولة.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ type: 'countries', continentFilter: 'all' })}
                  className="text-xs font-medium text-[#1b3b6f] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  عرض جميع الدول ({ALL_COUNTRIES.length})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#e2ddd2] dark:bg-slate-800 border border-[#e2ddd2] dark:border-slate-800">
                {featuredCountries.map((c) => (
                  <button
                    key={c.cca3}
                    type="button"
                    onClick={() => navigate({ type: 'country', cca3: c.cca3 })}
                    className="group flex flex-col justify-between bg-white dark:bg-[#131b26] p-5 text-right hover:bg-[#faf9f6] dark:hover:bg-[#182230] transition-colors"
                  >
                    <div>
                      <FlagMark country={c} size="md" />
                      <h3 className="mt-3.5 font-serif text-xl font-bold text-[#1a1816] dark:text-slate-50 group-hover:text-[#1b3b6f] dark:group-hover:text-sky-300">
                        {c.nameAr}
                      </h3>
                      <div className="mt-1 text-xs text-[#766e64] dark:text-slate-400 tabular-nums">
                        <span>{c.capitalAr[0]}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{formatArea(c.areaKm2)}</span>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs font-medium text-[#1b3b6f] dark:text-sky-400">
                      <span>افتح الموسوعة</span>
                      <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {view.type === 'continent' && (
          <ContinentView
            continentId={view.continentId}
            enrichments={enrichments}
            onBackHome={() => navigate({ type: 'home' })}
            onSelectCountry={(cca3) => navigate({ type: 'country', cca3 })}
          />
        )}

        {view.type === 'countries' && (
          <CountriesDirectory
            countries={ALL_COUNTRIES}
            enrichments={enrichments}
            initialContinent={view.continentFilter || 'all'}
            onSelectCountry={(cca3) => navigate({ type: 'country', cca3 })}
          />
        )}

        {view.type === 'country' && (
          <CountryDetailView
            cca3={view.cca3}
            enrichments={enrichments}
            onBackHome={() => navigate({ type: 'home' })}
            onSelectContinent={(continentId: ContinentId) =>
              navigate({ type: 'continent', continentId })
            }
            onSelectCountry={(cca3) => navigate({ type: 'country', cca3 })}
            onCompareCountry={(cca3) => navigate({ type: 'compare', initialCodes: [cca3] })}
          />
        )}

        {view.type === 'compare' && (
          <CompareView
            countries={ALL_COUNTRIES}
            enrichments={enrichments}
            initialCodes={view.initialCodes}
            onBackHome={() => navigate({ type: 'home' })}
            onSelectCountry={(cca3) => navigate({ type: 'country', cca3 })}
          />
        )}
      </main>

      {/* Quiet Editorial Footer with Reading Theme Switch & Mobile Quick Links */}
      <footer className="mt-16 border-t border-[#e2ddd2] dark:border-slate-800 bg-[#f4f1ea] dark:bg-[#0b1017]">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            <div>
              <div className="font-serif text-2xl font-bold text-[#1a1816] dark:text-slate-50">
                الأطلس العالمي الشامل
              </div>
              <p className="mt-2 max-w-sm text-xs text-[#5a544c] dark:text-slate-400 leading-relaxed">
                مرجع جغرافي وموسوعي عربي يضم قارات العالم السبع وجميع الدول والأقاليم، مدعوماً بالخرائط التفاعلية والمقالات التفصيلية.
              </p>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#5a544c] dark:text-slate-300">
              {CONTINENTS.map((cont) => (
                <button
                  key={cont.id}
                  type="button"
                  onClick={() => navigate({ type: 'continent', continentId: cont.id })}
                  className="hover:text-[#1b3b6f] dark:hover:text-sky-400 transition-colors"
                >
                  {cont.nameAr}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="inline-flex items-center gap-2 self-start border border-[#d6cfc2] dark:border-slate-700 bg-white dark:bg-[#131b26] px-3.5 py-2 text-xs font-medium text-[#1a1816] dark:text-slate-200 hover:bg-[#faf9f6] dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'وضع القراءة النهاري' : 'وضع القراءة الليلي'}</span>
            </button>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#e2ddd2] dark:border-slate-800 pt-5 text-[11px] text-[#766e64] dark:text-slate-500">
            <span>البيانات الجغرافية والسكانية من Open Data &amp; REST Countries · المقالات الموسوعية من ويكيبيديا العربية</span>
            <span className="tabular-nums">جميع القارات السبع · {ALL_COUNTRIES.length} دولة وإقليماً</span>
          </div>
        </div>
      </footer>

      {/* Mobile Compact Bottom Navigation Bar (only on small screens, well under 15% viewport height) */}
      <nav
        aria-label="التنقل السريع للهاتف"
        className="md:hidden sticky bottom-0 z-30 flex items-center justify-around border-t border-[#e2ddd2] dark:border-slate-800 bg-[#faf9f6]/95 dark:bg-[#0e131b]/95 backdrop-blur-sm h-12 px-2 text-xs font-medium"
      >
        <button
          type="button"
          onClick={() => navigate({ type: 'home' })}
          className={`px-3 py-1.5 ${view.type === 'home' ? 'text-[#1b3b6f] dark:text-sky-400 font-semibold' : 'text-[#5a544c] dark:text-slate-400'}`}
        >
          الرئيسية
        </button>
        <button
          type="button"
          onClick={scrollToContinents}
          className={`px-3 py-1.5 ${view.type === 'continent' ? 'text-[#1b3b6f] dark:text-sky-400 font-semibold' : 'text-[#5a544c] dark:text-slate-400'}`}
        >
          القارات
        </button>
        <button
          type="button"
          onClick={() => navigate({ type: 'countries', continentFilter: 'all' })}
          className={`px-3 py-1.5 ${view.type === 'countries' ? 'text-[#1b3b6f] dark:text-sky-400 font-semibold' : 'text-[#5a544c] dark:text-slate-400'}`}
        >
          الدول
        </button>
        <button
          type="button"
          onClick={() => navigate({ type: 'compare' })}
          className={`px-3 py-1.5 ${view.type === 'compare' ? 'text-[#1b3b6f] dark:text-sky-400 font-semibold' : 'text-[#5a544c] dark:text-slate-400'}`}
        >
          مقارنة
        </button>
      </nav>

      {/* Instant Search Modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        countries={ALL_COUNTRIES}
        enrichments={enrichments}
        onSelectCountry={(cca3) => navigate({ type: 'country', cca3 })}
        onSelectContinent={(continentId) => navigate({ type: 'continent', continentId })}
      />
    </div>
  );
}

export default App;
