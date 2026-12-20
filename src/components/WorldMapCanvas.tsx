import { useMemo, useState } from 'react';
import { geoMercator, geoNaturalEarth1, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlasRaw from 'world-atlas/countries-110m.json';
import type { ContinentId, CountryRecord, RestCountryEnrichment } from '../types/atlas';
import { COUNTRIES_BY_CCN3, formatArea, formatCompactPop } from '../data/countries';
import { CONTINENTS_BY_ID } from '../data/continents';

interface WorldMapCanvasProps {
  mode: 'world' | 'continent' | 'country';
  activeContinent?: ContinentId;
  highlightCca3?: string;
  neighborCca3s?: string[];
  enrichments?: Record<string, RestCountryEnrichment>;
  onSelectCountry?: (cca3: string) => void;
  heightClass?: string;
}

const CONTINENT_FILL_CLASS: Record<ContinentId, string> = {
  asia: 'fill-[#cad6e5] dark:fill-[#274265]',
  africa: 'fill-[#e5d8c3] dark:fill-[#4f4030]',
  europe: 'fill-[#c3d3d8] dark:fill-[#26444e]',
  'north-america': 'fill-[#d7d8cc] dark:fill-[#394136]',
  'south-america': 'fill-[#cad8cf] dark:fill-[#294438]',
  oceania: 'fill-[#d8cfd9] dark:fill-[#3f3547]',
  antarctica: 'fill-[#e5eaf0] dark:fill-[#2d3a4d]',
};

interface GeoFeatureItem {
  id: string;
  pathD: string;
  country?: CountryRecord;
}

export function WorldMapCanvas({
  mode,
  activeContinent,
  highlightCca3,
  neighborCca3s = [],
  enrichments = {},
  onSelectCountry,
  heightClass = 'h-[420px]',
}: WorldMapCanvasProps) {
  const [hovered, setHovered] = useState<{
    country: CountryRecord;
    x: number;
    y: number;
    containerWidth: number;
  } | null>(null);

  const width = mode === 'country' ? 420 : 960;
  const height = mode === 'country' ? 300 : mode === 'continent' ? 460 : 500;

  const { features, graticulePath } = useMemo(() => {
    const topology = worldAtlasRaw as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const geojson = feature(topology, topology.objects.countries);

    let projection;
    if (mode === 'country' && highlightCca3) {
      const targetFeature = geojson.features.find((f) => {
        const rawId = f.id != null ? String(f.id).trim() : '';
        if (!rawId) return false;
        const idStr = rawId.padStart(3, '0');
        return COUNTRIES_BY_CCN3[idStr]?.cca3 === highlightCca3;
      });
      if (targetFeature) {
        projection = geoMercator().fitExtent(
          [
            [68, 52],
            [width - 68, height - 52],
          ],
          targetFeature,
        );
      } else {
        projection = geoNaturalEarth1()
          .scale(140)
          .translate([width / 2, height / 2]);
      }
    } else if (mode === 'continent' && activeContinent) {
      const info = CONTINENTS_BY_ID[activeContinent];
      if (activeContinent === 'antarctica') {
        projection = geoOrthographic()
          .rotate([0, 90])
          .scale(260)
          .translate([width / 2, height / 2]);
      } else {
        projection = geoNaturalEarth1()
          .center(info.mapCenter)
          .scale(info.mapScale)
          .translate([width / 2, height / 2]);
      }
    } else {
      projection = geoNaturalEarth1()
        .scale(178)
        .translate([width / 2, height / 2 + 12]);
    }

    const pathGenerator = geoPath().projection(projection);
    const items: GeoFeatureItem[] = [];

    geojson.features.forEach((f, idx) => {
      const d = pathGenerator(f);
      if (!d) return;
      const rawId = f.id != null ? String(f.id).trim() : '';
      const idStr = rawId ? rawId.padStart(3, '0') : '';
      const matched = idStr ? COUNTRIES_BY_CCN3[idStr] : undefined;
      items.push({
        id: `feat-${idx}-${idStr || 'none'}-${matched?.cca3 || 'unmapped'}`,
        pathD: d,
        country: matched,
      });
    });

    // Subtle ocean sphere outline for world / orthographic views
    const spherePath = pathGenerator({ type: 'Sphere' }) || '';

    return { features: items, graticulePath: spherePath };
  }, [mode, activeContinent, highlightCca3, width, height]);

  const neighborSet = useMemo(() => new Set(neighborCca3s), [neighborCca3s]);

  return (
    <div
      className={`relative w-full overflow-hidden border border-[#e2ddd2] dark:border-slate-800 bg-[#edf2f7] dark:bg-[#101926] ${heightClass}`}
      onMouseLeave={() => setHovered(null)}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-full w-full select-none"
        role="img"
        aria-label={
          mode === 'world'
            ? 'خريطة العالم التفاعلية لجميع القارات والدول'
            : mode === 'continent' && activeContinent
              ? `خريطة قارة ${CONTINENTS_BY_ID[activeContinent].nameAr}`
              : 'خريطة الموقع الجغرافي للدولة'
        }
      >
        {graticulePath && mode !== 'country' && (
          <path
            d={graticulePath}
            className="fill-[#e6eef6] dark:fill-[#132032] stroke-[#cbd5e1] dark:stroke-slate-700"
            strokeWidth={0.8}
          />
        )}

        <g>
          {features.map((item) => {
            const c = item.country;
            const isHighlighted = Boolean(highlightCca3 && c?.cca3 === highlightCca3);
            const isNeighbor = Boolean(c && neighborSet.has(c.cca3));
            const isInActiveContinent =
              mode === 'continent' && activeContinent && c?.continentId === activeContinent;
            const isHovered = Boolean(hovered?.country && c?.cca3 === hovered.country.cca3);

            let fillClass = '';

            if (mode === 'country') {
              if (isHighlighted) {
                fillClass = 'fill-[#1b3b6f] dark:fill-[#60a5fa]';
              } else if (isNeighbor) {
                fillClass = 'fill-[#d4c7b0] dark:fill-[#3e4c5e]';
              } else {
                fillClass = 'fill-[#e4dfd5] dark:fill-[#1f2937]';
              }
            } else if (mode === 'continent' && activeContinent) {
              if (isInActiveContinent) {
                fillClass = isHovered
                  ? 'fill-[#1b3b6f] dark:fill-[#60a5fa]'
                  : 'fill-[#c8d5e5] dark:fill-[#2b4c77]';
              } else {
                fillClass = 'fill-[#e5e2dc] dark:fill-[#1b2432]';
              }
            } else if (c) {
              fillClass = isHovered
                ? 'fill-[#1b3b6f] dark:fill-[#60a5fa]'
                : CONTINENT_FILL_CLASS[c.continentId];
            } else {
              fillClass = 'fill-[#dcd8cf] dark:fill-[#1c2635]';
            }

            const clickable = Boolean(c && onSelectCountry);

            return (
              <path
                key={item.id}
                d={item.pathD}
                className={`${fillClass} stroke-[#faf9f6] dark:stroke-[#0e131b] transition-colors duration-150 ${
                  clickable ? 'cursor-pointer' : ''
                }`}
                strokeWidth={isHighlighted ? 1.2 : 0.65}
                onMouseMove={(e) => {
                  if (!c) return;
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  setHovered({
                    country: c,
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                    containerWidth: rect.width,
                  });
                }}
                onMouseLeave={() => setHovered(null)}
                onClick={() => {
                  if (c && onSelectCountry) onSelectCountry(c.cca3);
                }}
              />
            );
          })}
        </g>
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute z-20 min-w-[180px] border border-[#d6cfc2] dark:border-slate-700 bg-[#faf9f6]/95 dark:bg-[#131b26]/95 px-3 py-2.5 text-right shadow-sm backdrop-blur-sm"
          style={{
            left: Math.min(
              Math.max(hovered.x + 14, 12),
              Math.max(12, hovered.containerWidth - 200),
            ),
            top: Math.max(hovered.y - 76, 12),
          }}
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1a1816] dark:text-slate-100">
            <span>{hovered.country.flagEmoji}</span>
            <span>{hovered.country.nameAr}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#5a544c] dark:text-slate-300 tabular-nums">
            <span>{hovered.country.capitalAr[0] || '—'}</span>
            <span aria-hidden="true">·</span>
            <span>{formatArea(hovered.country.areaKm2)}</span>
          </div>
          {enrichments[hovered.country.cca3]?.population ? (
            <div className="mt-0.5 text-xs text-[#766e64] dark:text-slate-400 tabular-nums">
              السكان: {formatCompactPop(enrichments[hovered.country.cca3]?.population)}
            </div>
          ) : null}
        </div>
      )}

      {mode === 'world' && (
        <div className="hidden sm:flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#e2ddd2] dark:border-slate-800 bg-[#faf9f6]/90 dark:bg-[#0e131b]/90 px-4 py-2 text-xs text-[#5a544c] dark:text-slate-400 absolute bottom-0 inset-x-0">
          <span>انقر على أي دولة لفتح ملفها الموسوعي الكامل</span>
          <span aria-hidden="true">·</span>
          <span>إسقاط ناتشرال إيرث التفاعلي</span>
        </div>
      )}
    </div>
  );
}
