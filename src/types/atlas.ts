export type ContinentId =
  | 'asia'
  | 'africa'
  | 'europe'
  | 'north-america'
  | 'south-america'
  | 'oceania'
  | 'antarctica';

export interface ContinentInfo {
  id: ContinentId;
  nameAr: string;
  nameEn: string;
  wikiTitle: string;
  image?: string;
  tagline: string;
  areaKm2: number;
  areaSharePercent: number;
  populationEstimate: number;
  highestPeak: string;
  lowestPoint: string;
  longestRiver: string;
  largestCountry: string;
  largestCity: string;
  languagesCount: string;
  climateOverview: string;
  summary: string;
  geographyEssay: string;
  historyEssay: string;
  economyEssay: string;
  cultureEssay: string;
  landmarks: Array<{ name: string; location: string; note: string }>;
  subregionsAr: string[];
  mapCenter: [number, number]; // [lon, lat]
  mapScale: number;
}

export interface CurrencyInfo {
  code: string;
  nameEn: string;
  nameAr: string;
  symbol: string;
}

export interface CountryRecord {
  cca2: string;
  cca3: string;
  ccn3: string;
  nameAr: string;
  officialNameAr: string;
  nameEn: string;
  officialNameEn: string;
  continentId: ContinentId;
  regionEn: string;
  subregionEn: string;
  subregionAr: string;
  capitalEn: string[];
  capitalAr: string[];
  areaKm2: number;
  latlng: [number, number];
  landlocked: boolean;
  independent: boolean;
  unMember: boolean;
  unRegionalGroup: string;
  borders: string[];
  currencies: CurrencyInfo[];
  languages: Array<{ code: string; nameEn: string; nameAr: string }>;
  callingCode: string;
  tld: string[];
  flagEmoji: string;
  demonymsEn: string;
  // Optional live enrichment fields (populated from REST Countries API)
  population?: number;
  flagSvg?: string;
  flagPng?: string;
  coatOfArmsSvg?: string;
  coatOfArmsPng?: string;
  timezones?: string[];
  drivingSide?: 'left' | 'right';
  startOfWeek?: string;
  gini?: { year: string; value: number };
  postalFormat?: string;
  googleMapsUrl?: string;
  openStreetMapsUrl?: string;
  altSpellings?: string[];
}

export interface RestCountryEnrichment {
  population?: number;
  flagSvg?: string;
  flagPng?: string;
  coatOfArmsSvg?: string;
  coatOfArmsPng?: string;
  timezones?: string[];
  drivingSide?: 'left' | 'right';
  startOfWeek?: string;
  gini?: { year: string; value: number };
  postalFormat?: string;
  googleMapsUrl?: string;
  openStreetMapsUrl?: string;
}

export interface WikiSubsection {
  id: string;
  title: string;
  paragraphs: string[];
}

export interface WikiSection {
  id: string;
  title: string;
  paragraphs: string[];
  subsections: WikiSubsection[];
  wordCount: number;
}

export interface WikiArticle {
  title: string;
  url: string;
  thumbnail?: string;
  introParagraphs: string[];
  sections: WikiSection[];
  totalWords: number;
  fetchedAt: number;
}

export type AppView =
  | { type: 'home' }
  | { type: 'continent'; continentId: ContinentId }
  | { type: 'countries'; continentFilter?: ContinentId | 'all' }
  | { type: 'country'; cca3: string }
  | { type: 'compare'; initialCodes?: string[] };
