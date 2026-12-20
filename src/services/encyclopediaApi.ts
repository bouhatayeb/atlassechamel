import type { RestCountryEnrichment, WikiArticle, WikiSection, WikiSubsection } from '../types/atlas';

const ENRICHMENT_CACHE_KEY = 'atlas_restcountries_v1';
const ENRICHMENT_TTL_MS = 1000 * 60 * 60 * 24; // 24h

let memoryEnrichment: Record<string, RestCountryEnrichment> | null = null;
const wikiMemoryCache = new Map<string, WikiArticle>();

export async function fetchAllCountryEnrichments(): Promise<Record<string, RestCountryEnrichment>> {
  if (memoryEnrichment) return memoryEnrichment;

  try {
    const cachedRaw = localStorage.getItem(ENRICHMENT_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as {
        ts: number;
        data: Record<string, RestCountryEnrichment>;
      };
      if (Date.now() - parsed.ts < ENRICHMENT_TTL_MS && parsed.data && Object.keys(parsed.data).length > 100) {
        memoryEnrichment = parsed.data;
        return parsed.data;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const fields = 'cca3,population,flags,coatOfArms,timezones,car,startOfWeek,gini,postalCode,maps';
  const res = await fetch(`https://restcountries.com/v3.1/all?fields=${fields}`);
  if (!res.ok) {
    throw new Error('تعذر تحميل البيانات السكانية المحدثة');
  }

  const items = (await res.json()) as Array<{
    cca3?: string;
    population?: number;
    flags?: { svg?: string; png?: string };
    coatOfArms?: { svg?: string; png?: string };
    timezones?: string[];
    car?: { side?: 'left' | 'right' };
    startOfWeek?: string;
    gini?: Record<string, number>;
    postalCode?: { format?: string };
    maps?: { googleMaps?: string; openStreetMaps?: string };
  }>;

  const map: Record<string, RestCountryEnrichment> = {};
  for (const item of items) {
    if (!item.cca3) continue;
    let giniObj: { year: string; value: number } | undefined;
    if (item.gini) {
      const years = Object.keys(item.gini).sort().reverse();
      if (years[0] !== undefined) {
        giniObj = { year: years[0], value: item.gini[years[0]] };
      }
    }
    map[item.cca3] = {
      population: item.population,
      flagSvg: item.flags?.svg,
      flagPng: item.flags?.png,
      coatOfArmsSvg: item.coatOfArms?.svg,
      coatOfArmsPng: item.coatOfArms?.png,
      timezones: item.timezones,
      drivingSide: item.car?.side,
      startOfWeek: item.startOfWeek,
      gini: giniObj,
      postalFormat: item.postalCode?.format,
      googleMapsUrl: item.maps?.googleMaps,
      openStreetMapsUrl: item.maps?.openStreetMaps,
    };
  }

  memoryEnrichment = map;
  try {
    localStorage.setItem(ENRICHMENT_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: map }));
  } catch {
    // Ignore quota errors
  }
  return map;
}

const SKIP_SECTION_TITLES = [
  'انظر أيضا',
  'انظر أيضاً',
  'مراجع',
  'المراجع',
  'وصلات خارجية',
  'روابط خارجية',
  'مصادر',
  'المصادر',
  'هوامش',
  'الهوامش',
  'ملاحظات',
  'قراءة إضافية',
  'معرض الصور',
  'بوابات',
];

function shouldSkipSection(title: string): boolean {
  const clean = title.trim();
  return SKIP_SECTION_TITLES.some((s) => clean === s || clean.startsWith(s + ' '));
}

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function parsePlainExtractToArticle(
  title: string,
  url: string,
  extract: string,
  thumbnail?: string,
): WikiArticle {
  const lines = extract.split('\n');
  const introParagraphs: string[] = [];
  const sections: WikiSection[] = [];

  let currentSection: WikiSection | null = null;
  let currentSub: WikiSubsection | null = null;
  let skippingSection = false;

  const pushParagraph = (raw: string) => {
    const text = raw.trim();
    if (!text || text.length < 18) return;
    if (skippingSection) return;
    if (currentSub) {
      currentSub.paragraphs.push(text);
    } else if (currentSection) {
      currentSection.paragraphs.push(text);
    } else {
      introParagraphs.push(text);
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Level 2 heading: == Title ==
    const h2 = trimmed.match(/^==\s*([^=]+?)\s*==$/);
    if (h2) {
      const hTitle = h2[1].trim();
      currentSub = null;
      if (shouldSkipSection(hTitle)) {
        skippingSection = true;
        currentSection = null;
        continue;
      }
      skippingSection = false;
      currentSection = {
        id: `sec-${sections.length + 1}`,
        title: hTitle,
        paragraphs: [],
        subsections: [],
        wordCount: 0,
      };
      sections.push(currentSection);
      continue;
    }

    // Level 3 heading: === Title ===
    const h3 = trimmed.match(/^===\s*([^=]+?)\s*===$/);
    if (h3) {
      if (skippingSection || !currentSection) continue;
      const subTitle = h3[1].trim();
      if (shouldSkipSection(subTitle)) {
        currentSub = null;
        continue;
      }
      currentSub = {
        id: `${currentSection.id}-sub-${currentSection.subsections.length + 1}`,
        title: subTitle,
        paragraphs: [],
      };
      currentSection.subsections.push(currentSub);
      continue;
    }

    // Level 4+ headings: flatten as bold-ish lead paragraph inside active section/sub
    const h4 = trimmed.match(/^====+\s*([^=]+?)\s*====+$/);
    if (h4) {
      if (skippingSection || !currentSection) continue;
      const label = h4[1].trim();
      if (label && !shouldSkipSection(label)) {
        currentSub = {
          id: `${currentSection.id}-sub-${currentSection.subsections.length + 1}`,
          title: label,
          paragraphs: [],
        };
        currentSection.subsections.push(currentSub);
      }
      continue;
    }

    pushParagraph(trimmed);
  }

  // Filter out empty sections/subsections and compute word counts
  const filteredSections: WikiSection[] = [];
  let totalWords = introParagraphs.reduce((sum, p) => sum + countWords(p), 0);

  for (const sec of sections) {
    const validSubs = sec.subsections.filter((s) => s.paragraphs.length > 0);
    const words =
      sec.paragraphs.reduce((sum, p) => sum + countWords(p), 0) +
      validSubs.reduce(
        (sum, sub) => sum + sub.paragraphs.reduce((ps, p) => ps + countWords(p), 0),
        0,
      );
    if (words < 15) continue;
    filteredSections.push({
      ...sec,
      subsections: validSubs,
      wordCount: words,
    });
    totalWords += words;
  }

  return {
    title,
    url,
    thumbnail,
    introParagraphs,
    sections: filteredSections,
    totalWords,
    fetchedAt: Date.now(),
  };
}

async function queryArabicWikipedia(title: string): Promise<WikiArticle | null> {
  const endpoint = new URL('https://ar.wikipedia.org/w/api.php');
  endpoint.searchParams.set('action', 'query');
  endpoint.searchParams.set('format', 'json');
  endpoint.searchParams.set('origin', '*');
  endpoint.searchParams.set('redirects', '1');
  endpoint.searchParams.set('prop', 'extracts|pageimages|info');
  endpoint.searchParams.set('inprop', 'url');
  endpoint.searchParams.set('explaintext', '1');
  endpoint.searchParams.set('pithumbsize', '1200');
  endpoint.searchParams.set('titles', title);

  const res = await fetch(endpoint.toString());
  if (!res.ok) return null;

  const json = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid?: number;
          missing?: boolean;
          title?: string;
          extract?: string;
          fullurl?: string;
          thumbnail?: { source?: string };
        }
      >;
    };
  };

  const pages = json.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  if (!page || page.missing || !page.extract || page.extract.length < 80) {
    return null;
  }

  return parsePlainExtractToArticle(
    page.title || title,
    page.fullurl || `https://ar.wikipedia.org/wiki/${encodeURIComponent(page.title || title)}`,
    page.extract,
    page.thumbnail?.source,
  );
}

async function searchArabicWikipediaTitle(query: string): Promise<string | null> {
  const endpoint = new URL('https://ar.wikipedia.org/w/api.php');
  endpoint.searchParams.set('action', 'query');
  endpoint.searchParams.set('format', 'json');
  endpoint.searchParams.set('origin', '*');
  endpoint.searchParams.set('list', 'search');
  endpoint.searchParams.set('srlimit', '1');
  endpoint.searchParams.set('srsearch', query);

  const res = await fetch(endpoint.toString());
  if (!res.ok) return null;
  const json = (await res.json()) as {
    query?: { search?: Array<{ title: string }> };
  };
  return json.query?.search?.[0]?.title ?? null;
}

export async function fetchArabicEncyclopediaArticle(
  candidates: string[],
  cacheKey: string,
): Promise<WikiArticle | null> {
  const cached = wikiMemoryCache.get(cacheKey);
  if (cached) return cached;

  // Try direct candidate titles first
  for (const candidate of candidates) {
    if (!candidate.trim()) continue;
    try {
      const article = await queryArabicWikipedia(candidate.trim());
      if (article && article.introParagraphs.length > 0) {
        wikiMemoryCache.set(cacheKey, article);
        return article;
      }
    } catch {
      // Try next candidate
    }
  }

  // Fallback to Wikipedia search using first candidate
  try {
    const first = candidates.find((c) => c.trim());
    if (first) {
      const resolvedTitle = await searchArabicWikipediaTitle(first);
      if (resolvedTitle) {
        const article = await queryArabicWikipedia(resolvedTitle);
        if (article) {
          wikiMemoryCache.set(cacheKey, article);
          return article;
        }
      }
    }
  } catch {
    // Graceful fallback to local data
  }

  return null;
}

export function getWikiCandidatesForCountry(
  nameAr: string,
  officialNameAr: string,
  overrideTitle?: string,
): string[] {
  const list: string[] = [];
  if (overrideTitle) list.push(overrideTitle);
  list.push(nameAr);
  if (officialNameAr && officialNameAr !== nameAr) list.push(officialNameAr);
  return Array.from(new Set(list));
}
