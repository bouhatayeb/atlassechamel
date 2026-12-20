import rawCountries from 'world-countries';
import type { ContinentId, CountryRecord, RestCountryEnrichment } from '../types/atlas';
import {
  CAPITAL_AR,
  CURRENCY_AR,
  LANGUAGE_AR,
  SUBREGION_AR,
  normalizeArabic,
} from './arabicTranslations';

// Polished Arabic display overrides where default dataset translations can be improved
const NAME_AR_OVERRIDES: Record<string, { common?: string; official?: string }> = {
  USA: { common: 'الولايات المتحدة الأمريكية', official: 'الولايات المتحدة الأمريكية' },
  GBR: { common: 'المملكة المتحدة', official: 'المملكة المتحدة لبريطانيا العظمى وأيرلندا الشمالية' },
  ARE: { common: 'الإمارات العربية المتحدة', official: 'دولة الإمارات العربية المتحدة' },
  SAU: { common: 'المملكة العربية السعودية', official: 'المملكة العربية السعودية' },
  PSE: { common: 'فلسطين', official: 'دولة فلسطين' },
  KOR: { common: 'كوريا الجنوبية', official: 'جمهورية كوريا' },
  PRK: { common: 'كوريا الشمالية', official: 'جمهورية كوريا الديمقراطية الشعبية' },
  RUS: { common: 'روسيا', official: 'الاتحاد الروسي' },
  IRN: { common: 'إيران', official: 'الجمهورية الإسلامية الإيرانية' },
  SYR: { common: 'سوريا', official: 'الجمهورية العربية السورية' },
  CZE: { common: 'التشيك', official: 'الجمهورية التشيكية' },
  NLD: { common: 'هولندا', official: 'مملكة هولندا' },
  CIV: { common: 'ساحل العاج', official: 'جمهورية ساحل العاج' },
  COD: { common: 'جمهورية الكونغو الديمقراطية', official: 'جمهورية الكونغو الديمقراطية' },
  COG: { common: 'جمهورية الكونغو', official: 'جمهورية الكونغو' },
  SWZ: { common: 'إسواتيني', official: 'مملكة إسواتيني' },
  TUR: { common: 'تركيا', official: 'الجمهورية التركية' },
  MKD: { common: 'مقدونيا الشمالية', official: 'جمهورية مقدونيا الشمالية' },
  ATA: { common: 'أنتاركتيكا (القارة القطبية الجنوبية)', official: 'القارة القطبية الجنوبية' },
  TWN: { common: 'تايوان', official: 'تايوان (جمهورية الصين)' },
  HKG: { common: 'هونغ كونغ', official: 'منطقة هونغ كونغ الإدارية الخاصة' },
  MAC: { common: 'ماكاو', official: 'منطقة ماكاو الإدارية الخاصة' },
  BIH: { common: 'البوسنة والهرسك', official: 'جمهورية البوسنة والهرسك' },
  GEO: { common: 'جورجيا', official: 'جورجيا' },
  JOR: { common: 'الأردن', official: 'المملكة الأردنية الهاشمية' },
  MAR: { common: 'المغرب', official: 'المملكة المغربية' },
  DZA: { common: 'الجزائر', official: 'الجمهورية الجزائرية الديمقراطية الشعبية' },
  TUN: { common: 'تونس', official: 'الجمهورية التونسية' },
  LBY: { common: 'ليبيا', official: 'دولة ليبيا' },
  EGY: { common: 'مصر', official: 'جمهورية مصر العربية' },
  SDN: { common: 'السودان', official: 'جمهورية السودان' },
  SSD: { common: 'جنوب السودان', official: 'جمهورية جنوب السودان' },
  SOM: { common: 'الصومال', official: 'جمهورية الصومال الفيدرالية' },
  MRT: { common: 'موريتانيا', official: 'الجمهورية الإسلامية الموريتانية' },
  COM: { common: 'جزر القمر', official: 'الاتحاد القمري' },
  BHR: { common: 'البحرين', official: 'مملكة البحرين' },
  KWT: { common: 'الكويت', official: 'دولة الكويت' },
  QAT: { common: 'قطر', official: 'دولة قطر' },
  OMN: { common: 'عُمان', official: 'سلطنة عُمان' },
  YEM: { common: 'اليمن', official: 'الجمهورية اليمنية' },
  IRQ: { common: 'العراق', official: 'جمهورية العراق' },
  LBN: { common: 'لبنان', official: 'الجمهورية اللبنانية' },
  DJI: { common: 'جيبوتي', official: 'جمهورية جيبوتي' },
};

// Disambiguated Arabic Wikipedia article titles for countries that share names or require precision
export const WIKI_TITLE_OVERRIDES: Record<string, string> = {
  GEO: 'جورجيا (بلد)',
  SDN: 'السودان',
  PSE: 'دولة فلسطين',
  USA: 'الولايات المتحدة',
  ARE: 'الإمارات العربية المتحدة',
  SAU: 'السعودية',
  GBR: 'المملكة المتحدة',
  CIV: 'ساحل العاج',
  COD: 'جمهورية الكونغو الديمقراطية',
  COG: 'جمهورية الكونغو',
  OMN: 'سلطنة عمان',
  NLD: 'هولندا',
  CZE: 'التشيك',
  ATA: 'القارة القطبية الجنوبية',
  TUR: 'تركيا',
  TWN: 'تايوان',
  PRK: 'كوريا الشمالية',
  KOR: 'كوريا الجنوبية',
  VIR: 'جزر العذراء الأمريكية',
  VGB: 'جزر العذراء البريطانية',
  VAT: 'الفاتيكان',
  MKD: 'مقدونيا الشمالية',
  LCA: 'سانت لوسيا',
  SPM: 'سان بيير وميكلون',
  CAF: 'جمهورية أفريقيا الوسطى',
  DOM: 'جمهورية الدومينيكان',
  IRL: 'أيرلندا',
  CYP: 'قبرص',
  COM: 'جزر القمر',
  BHS: 'جزر البهاما',
  FSM: 'ولايات ميكرونيسيا المتحدة',
  MHL: 'جزر مارشال',
  SLB: 'جزر سليمان',
  PHL: 'الفلبين',
  MDV: 'جزر المالديف',
  SYC: 'سيشل',
};

function mapContinent(region: string, subregion: string): ContinentId {
  if (region === 'Asia') return 'asia';
  if (region === 'Africa') return 'africa';
  if (region === 'Europe') return 'europe';
  if (region === 'Oceania') return 'oceania';
  if (region === 'Antarctic') return 'antarctica';
  if (region === 'Americas') {
    if (subregion === 'South America') return 'south-america';
    return 'north-america';
  }
  return 'asia';
}

export const ALL_COUNTRIES: CountryRecord[] = rawCountries
  .map((c) => {
    const override = NAME_AR_OVERRIDES[c.cca3];
    const nameAr = override?.common || c.translations?.ara?.common || c.name.common;
    const officialNameAr = override?.official || c.translations?.ara?.official || nameAr;
    const callingCode = c.idd?.root
      ? c.idd.suffixes && c.idd.suffixes.length === 1
        ? `${c.idd.root}${c.idd.suffixes[0]}`
        : c.idd.root
      : '—';

    const currencies = Object.entries(c.currencies || {}).map(([code, cur]) => ({
      code,
      nameEn: cur.name,
      nameAr: CURRENCY_AR[code] || cur.name,
      symbol: cur.symbol || '',
    }));

    const languages = Object.entries(c.languages || {}).map(([code, langName]) => ({
      code,
      nameEn: langName,
      nameAr: LANGUAGE_AR[code] || langName,
    }));

    const capitalEn = Array.isArray(c.capital) ? c.capital : [];
    const capitalAr = capitalEn.map((cap) => CAPITAL_AR[cap] || cap);

    return {
      cca2: c.cca2,
      cca3: c.cca3,
      ccn3: c.ccn3,
      nameAr,
      officialNameAr,
      nameEn: c.name.common,
      officialNameEn: c.name.official,
      continentId: mapContinent(c.region, c.subregion),
      regionEn: c.region,
      subregionEn: c.subregion || '',
      subregionAr: SUBREGION_AR[c.subregion || ''] || c.subregion || 'غير محدد',
      capitalEn,
      capitalAr,
      areaKm2: Number(c.area) || 0,
      latlng: [c.latlng?.[0] ?? 0, c.latlng?.[1] ?? 0] as [number, number],
      landlocked: Boolean(c.landlocked),
      independent: Boolean(c.independent),
      unMember: Boolean(c.unMember),
      unRegionalGroup: (c as { unRegionalGroup?: string }).unRegionalGroup || '',
      borders: Array.isArray(c.borders) ? c.borders : [],
      currencies,
      languages,
      callingCode,
      tld: Array.isArray(c.tld) ? c.tld : [],
      flagEmoji: c.flag || '',
      demonymsEn: c.demonyms?.eng?.m || '',
      altSpellings: Array.isArray(c.altSpellings) ? c.altSpellings : [],
    };
  })
  .sort((a, b) => a.nameAr.localeCompare(b.nameAr, 'ar'));

export const COUNTRIES_BY_CCA3: Record<string, CountryRecord> = ALL_COUNTRIES.reduce(
  (acc, item) => {
    acc[item.cca3] = item;
    return acc;
  },
  {} as Record<string, CountryRecord>,
);

export const COUNTRIES_BY_CCN3: Record<string, CountryRecord> = ALL_COUNTRIES.reduce(
  (acc, item) => {
    if (item.ccn3) {
      acc[item.ccn3] = item;
    }
    return acc;
  },
  {} as Record<string, CountryRecord>,
);

export function mergeCountryEnrichment(
  base: CountryRecord,
  enrichment?: RestCountryEnrichment,
): CountryRecord {
  if (!enrichment) return base;
  return {
    ...base,
    ...enrichment,
  };
}

export function getContinentCountries(continentId: ContinentId): CountryRecord[] {
  return ALL_COUNTRIES.filter((c) => c.continentId === continentId);
}

export function getContinentStats(
  continentId: ContinentId,
  enrichments: Record<string, RestCountryEnrichment>,
) {
  const list = getContinentCountries(continentId);
  const unMembers = list.filter((c) => c.unMember).length;
  const territories = list.length - unMembers;
  const landlockedCount = list.filter((c) => c.landlocked).length;
  const totalPopulation = list.reduce(
    (sum, c) => sum + (enrichments[c.cca3]?.population ?? 0),
    0,
  );
  return {
    totalEntities: list.length,
    unMembers,
    territories,
    landlockedCount,
    totalPopulation,
  };
}

export function searchCountries(
  countries: CountryRecord[],
  query: string,
): CountryRecord[] {
  const q = normalizeArabic(query);
  if (!q) return countries;
  return countries.filter((c) => {
    const fields = [
      c.nameAr,
      c.officialNameAr,
      c.nameEn,
      c.officialNameEn,
      c.cca2,
      c.cca3,
      c.subregionAr,
      ...c.capitalAr,
      ...c.capitalEn,
      ...c.languages.map((l) => l.nameAr),
      ...c.currencies.map((cur) => cur.nameAr),
    ];
    return fields.some((f) => normalizeArabic(f || '').includes(q));
  });
}

// Formatting utilities (Western digits with Arabic labels for maximum tabular precision)
export function formatNumber(n: number | undefined): string {
  if (n === undefined || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US').format(Math.round(n));
}

export function formatArea(km2: number): string {
  if (!km2 || km2 <= 0) return 'أقل من 1 كم²';
  if (km2 < 10) return `${km2.toFixed(1)} كم²`;
  return `${formatNumber(km2)} كم²`;
}

export function formatDensity(population: number | undefined, areaKm2: number): string {
  if (!population || !areaKm2 || areaKm2 <= 0) return '—';
  const density = population / areaKm2;
  if (density < 1) return `${density.toFixed(2)} نسمة/كم²`;
  return `${formatNumber(density)} نسمة/كم²`;
}

export function formatCoordinates([lat, lng]: [number, number]): string {
  const latDir = lat >= 0 ? 'ش' : 'ج';
  const lngDir = lng >= 0 ? 'ق' : 'غ';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}، ${Math.abs(lng).toFixed(2)}° ${lngDir}`;
}

export function formatCompactPop(n: number | undefined): string {
  if (!n) return '—';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} مليار`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} مليون`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} ألف`;
  return formatNumber(n);
}

// Build a thorough local analytical Arabic profile for any country so the page is rich even before/without Wikipedia
export function buildCountryAnalyticalNotes(
  country: CountryRecord,
  continentNameAr: string,
): Array<{ title: string; body: string }> {
  const borderCountries = country.borders
    .map((code) => COUNTRIES_BY_CCA3[code]?.nameAr)
    .filter(Boolean) as string[];

  const density =
    country.population && country.areaKm2 > 0
      ? country.population / country.areaKm2
      : undefined;

  const sizeDescriptor =
    country.areaKm2 >= 2_000_000
      ? 'من أكبر دول العالم مساحةً وتتمتع بامتداد جغرافي قاري واسع'
      : country.areaKm2 >= 500_000
        ? 'ذات مساحة كبيرة تتيح تنوعاً واضحاً في التضاريس والأقاليم المناخية'
        : country.areaKm2 >= 100_000
          ? 'ذات مساحة متوسطة متوازنة جغرافياً'
          : country.areaKm2 >= 10_000
            ? 'ذات مساحة مدمجة تسهل الترابط الإداري والاقتصادي بين مناطقها'
            : 'من الدول أو الأقاليم الصغيرة أو الجزرية ذات الطابع الجغرافي المركز';

  const coastalNote = country.landlocked
    ? 'وهي دولة حبيسة (غير ساحلية) لا تملك منفذاً مباشراً على البحار والمحيطات المفتوحة، مما يجعل ممراتها البرية وعلاقاتها مع دول الجوار ركيزة محورية للتجارة الخارجية.'
    : 'وتمتلك واجهة بحرية تمنحها وصولاً مباشراً إلى ممرات الملاحة الدولية والموارد البحرية والتجارة الخارجية.';

  const bordersNote =
    borderCountries.length > 0
      ? `تشترك في حدود برية مع ${borderCountries.length} ${borderCountries.length === 1 ? 'دولة' : borderCountries.length === 2 ? 'دولتين' : 'دول'}: ${borderCountries.join('، ')}.`
      : 'لا تشترك في حدود برية مع دول أخرى، لكونها جزيرة أو أرخبيلاً بحرياً مستقلاً جغرافياً.';

  const statusNote = country.unMember
    ? `تتمتع «${country.nameAr}» بعضوية كاملة في منظمة الأمم المتحدة وتُعد دولة ذات سيادة معترف بها دولياً`
    : country.independent
      ? `تُصنّف «${country.nameAr}» كدولة مستقلة ذات وضع دبلوماسي خاص خارج العضوية الكاملة في الأمم المتحدة`
      : `يُصنّف «${country.nameAr}» كإقليم ذي حكم ذاتي أو تبعية خاصة ضمن قارة ${continentNameAr}`;

  const langsText =
    country.languages.length > 0
      ? country.languages.map((l) => l.nameAr).join('، ')
      : 'لا توجد لغة رسمية مسجلة دولياً';

  const curText =
    country.currencies.length > 0
      ? country.currencies.map((cur) => `${cur.nameAr} (${cur.code}${cur.symbol ? ` ${cur.symbol}` : ''})`).join('، ')
      : 'لا توجد عملة رسمية محددة';

  return [
    {
      title: 'الموقع الجغرافي والامتداد الإقليمي',
      body: `تقع ${country.nameAr} (الاسم الرسمي: ${country.officialNameAr}) ضمن إقليم ${country.subregionAr} في قارة ${continentNameAr}، وتتركز عند الإحداثيات الجغرافية ${formatCoordinates(country.latlng)}. وتبلغ مساحتها الإجمالية ${formatArea(country.areaKm2)}، ما يجعلها ${sizeDescriptor}. ${coastalNote} ${bordersNote}`,
    },
    {
      title: 'المكانة الدولية والتركيبة الإدارية',
      body: `${statusNote}. ${country.capitalAr.length > 0 ? `تُعد «${country.capitalAr.join(' و')}» العاصمة المعتمدة ومركز الإدارة السياسية والمؤسسات الحكومية.` : 'ولا توجد عاصمة إدارية دائمة مسجلة.'} ${country.drivingSide ? `ويُسير فيها نظام المرور على الجانب ${country.drivingSide === 'right' ? 'الأيمن' : 'الأيسر'} من الطريق.` : ''} ${country.tld.length > 0 ? `كما تستخدم النطاق الوطني للإنترنت (${country.tld.join('، ')}) ورمز الاتصال الدولي (${country.callingCode}).` : ''}`,
    },
    {
      title: 'السمات الديموغرافية واللغوية والنقدية',
      body: `${country.population ? `يبلغ عدد سكانها نحو ${formatNumber(country.population)} نسمة، بكثافة سكانية تقارب ${formatDensity(country.population, country.areaKm2)}${density && density > 300 ? ' (تُعد من الكثافات المرتفعة عالمياً)' : density && density < 15 ? ' (تُعد من الكثافات المنخفضة عالمياً)' : ''}. ` : ''}وتشمل اللغات الرسمية أو المعتمدة فيها: ${langsText}. وعلى الصعيد النقدي، تعتمد العملة: ${curText}.`,
    },
  ];
}
