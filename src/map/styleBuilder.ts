import type { StyleSpecification } from 'maplibre-gl';
import type { AdminIndex } from '../types/admin';
import type { Clue } from '../types/clue';
import type { WorldCountryEntry } from '../types/country';
import { CATEGORY_MAP } from '../data/categories';
import { DEFAULT_SV_TILE_URL } from '../store/useMapStore';

export const OPENFREEMAP_LIBERTY_URL = 'https://tiles.openfreemap.org/styles/liberty';

export const ESRI_SATELLITE_TILES = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
];

export const ESRI_HYBRID_LABELS_TILES = [
  'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
];

export const ESRI_STREET_FALLBACK_TILES = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
];

export const ESRI_DARK_CANVAS_TILES = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
];

export const AWS_TERRARIUM_TILES = [
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
];

export const LAYER_IDS = {
  SATELLITE: 'geometa-esri-satellite',
  HILLSHADE: 'geometa-hillshade',
  WORLD_PULSE: 'geometa-world-pulse',
  WORLD_DOT: 'geometa-world-dot',
  WORLD_LABEL: 'geometa-world-label',
  SV_COVERAGE: 'geometa-sv-coverage',
  PROVINCES_FILL: 'geometa-provinces-fill',
  PROVINCES_LINE: 'geometa-provinces-line',
  KABUPATENS_FILL: 'geometa-kabupatens-fill',
  KABUPATENS_LINE: 'geometa-kabupatens-line',
  META_POLY_FILL: 'geometa-meta-poly-fill',
  META_POLY_LINE: 'geometa-meta-poly-line',
  HYBRID_LABELS: 'geometa-hybrid-labels',
  PROVINCES_LABEL: 'geometa-provinces-label',
  KABUPATENS_LABEL: 'geometa-kabupatens-label',
  META_PIN_HALO: 'geometa-meta-pin-halo',
  META_PIN_CIRCLE: 'geometa-meta-pin-circle',
  META_PIN_LABEL: 'geometa-meta-pin-label',
  QUIZ_LINE: 'geometa-quiz-line',
  QUIZ_POINTS: 'geometa-quiz-points',
} as const;

export const SOURCE_IDS = {
  SATELLITE: 'geometa-esri-satellite-src',
  HYBRID_LABELS: 'geometa-hybrid-labels-src',
  TERRAIN_DEM: 'geometa-terrain-dem-src',
  HILLSHADE_DEM: 'geometa-hillshade-dem-src',
  WORLD_COUNTRIES: 'geometa-world-countries-src',
  SV_COVERAGE: 'geometa-sv-coverage-src',
  PROVINCES: 'geometa-provinces-src',
  PROVINCES_LABELS: 'geometa-provinces-labels-src',
  KABUPATENS: 'geometa-kabupatens-src',
  KABUPATENS_LABELS: 'geometa-kabupatens-labels-src',
  META_POLYGONS: 'geometa-meta-polygons-src',
  META_PINS: 'geometa-meta-pins-src',
  QUIZ_FEEDBACK: 'geometa-quiz-feedback-src',
} as const;

export function buildWorldCountriesGeoJson(
  countries: WorldCountryEntry[],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: countries.map((c, idx) => ({
      type: 'Feature',
      id: 100 + idx,
      properties: {
        iso2: c.iso2,
        nameDe: c.nameDe,
        name: c.name,
        status: c.status,
        teaser: c.teaser,
        continent: c.continent,
        defaultZoom: c.defaultZoom,
        badgeLabel: c.status === 'active' ? `${c.nameDe} · AKTIV` : `${c.nameDe}`,
      },
      geometry: {
        type: 'Point',
        coordinates: c.center,
      },
    })),
  };
}

export function buildAdminLabelGeoJson(
  entries: AdminIndex['provinces'] | AdminIndex['kabupatens'],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: entries.map((e) => ({
      type: 'Feature',
      id: e.numericId,
      properties: {
        id: e.id,
        name: e.name,
        adminType: e.adminType,
        provinceName: e.provinceName || '',
        islandGroup: e.islandGroup,
      },
      geometry: {
        type: 'Point',
        coordinates: e.center,
      },
    })),
  };
}

export function buildClueGeoJsonCollections(clues: Clue[], selectedClueId: string | null) {
  const polygonFeatures: GeoJSON.Feature[] = [];
  const pinFeatures: GeoJSON.Feature<GeoJSON.Point>[] = [];

  clues.forEach((clue, idx) => {
    const cat = CATEGORY_MAP[clue.category];
    const baseProps = {
      id: clue.id,
      title: clue.title,
      subtitle: clue.subtitle || '',
      category: clue.category,
      categoryLabel: cat.shortLabel,
      color: cat.color,
      fillColor: cat.fillColor,
      importance: clue.importance,
      minZoom: clue.minZoom,
      regionLabel: clue.regionLabel,
      isSelected: clue.id === selectedClueId,
      isPolygon: clue.geometry.type !== 'Point',
    };

    if (clue.geometry.type === 'Polygon' || clue.geometry.type === 'MultiPolygon') {
      polygonFeatures.push({
        type: 'Feature',
        id: 50000 + idx,
        properties: baseProps,
        geometry: clue.geometry,
      });
    }

    pinFeatures.push({
      type: 'Feature',
      id: 60000 + idx,
      properties: baseProps,
      geometry: {
        type: 'Point',
        coordinates: clue.focusPoint,
      },
    });
  });

  return {
    polygons: {
      type: 'FeatureCollection' as const,
      features: polygonFeatures,
    },
    pins: {
      type: 'FeatureCollection' as const,
      features: pinFeatures,
    },
  };
}

function buildFallbackBaseStyle(): StyleSpecification {
  return {
    version: 8,
    name: 'GeoMeta Esri Street Fallback',
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      'esri-street-fallback': {
        type: 'raster',
        tiles: ESRI_STREET_FALLBACK_TILES,
        tileSize: 256,
        attribution: 'Tiles &copy; Esri',
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': '#0b1220' },
      },
      {
        id: 'esri-street-layer',
        type: 'raster',
        source: 'esri-street-fallback',
      },
    ],
  };
}

export async function createUnifiedMapStyle(params: {
  worldCountries: WorldCountryEntry[];
  provincesGeoJsonUrl: string;
  kabupatensGeoJsonUrl: string;
  adminIndex: AdminIndex;
  svTileUrl?: string;
}): Promise<StyleSpecification> {
  let baseStyle: StyleSpecification;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(OPENFREEMAP_LIBERTY_URL, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    baseStyle = (await res.json()) as StyleSpecification;
  } catch {
    baseStyle = buildFallbackBaseStyle();
  }

  const fontStack = ['Noto Sans Regular'];
  const fontStackBold = ['Noto Sans Bold'];
  const emptyFc: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

  const sources: StyleSpecification['sources'] = {
    ...baseStyle.sources,
    [SOURCE_IDS.SATELLITE]: {
      type: 'raster',
      tiles: ESRI_SATELLITE_TILES,
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
    },
    [SOURCE_IDS.HYBRID_LABELS]: {
      type: 'raster',
      tiles: ESRI_HYBRID_LABELS_TILES,
      tileSize: 256,
      maxzoom: 18,
    },
    [SOURCE_IDS.TERRAIN_DEM]: {
      type: 'raster-dem',
      tiles: AWS_TERRARIUM_TILES,
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 15,
    },
    [SOURCE_IDS.HILLSHADE_DEM]: {
      type: 'raster-dem',
      tiles: AWS_TERRARIUM_TILES,
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 15,
    },
    [SOURCE_IDS.WORLD_COUNTRIES]: {
      type: 'geojson',
      data: buildWorldCountriesGeoJson(params.worldCountries),
    },
    [SOURCE_IDS.SV_COVERAGE]: {
      type: 'raster',
      tiles: [params.svTileUrl || DEFAULT_SV_TILE_URL],
      tileSize: 256,
      maxzoom: 18,
    },
    [SOURCE_IDS.PROVINCES]: {
      type: 'geojson',
      data: params.provincesGeoJsonUrl,
      tolerance: 0.4,
      buffer: 64,
    },
    [SOURCE_IDS.PROVINCES_LABELS]: {
      type: 'geojson',
      data: buildAdminLabelGeoJson(params.adminIndex.provinces),
    },
    [SOURCE_IDS.KABUPATENS]: {
      type: 'geojson',
      data: params.kabupatensGeoJsonUrl,
      tolerance: 0.5,
      buffer: 64,
    },
    [SOURCE_IDS.KABUPATENS_LABELS]: {
      type: 'geojson',
      data: buildAdminLabelGeoJson(params.adminIndex.kabupatens),
    },
    [SOURCE_IDS.META_POLYGONS]: {
      type: 'geojson',
      data: emptyFc,
    },
    [SOURCE_IDS.META_PINS]: {
      type: 'geojson',
      data: emptyFc,
    },
    [SOURCE_IDS.QUIZ_FEEDBACK]: {
      type: 'geojson',
      data: emptyFc,
    },
  };

  // NOTE: In MapLibre GL style spec, `['zoom']` MUST ONLY be the input of a top-level
  // `interpolate`/`step` expression (never nested inside `['case', ...]`).
  const overlayLayers: StyleSpecification['layers'] = [
    // 2. Satellite Raster
    {
      id: LAYER_IDS.SATELLITE,
      type: 'raster',
      source: SOURCE_IDS.SATELLITE,
      layout: { visibility: 'none' },
      paint: { 'raster-opacity': 1 },
    },
    // 3. Hillshade Relief
    {
      id: LAYER_IDS.HILLSHADE,
      type: 'hillshade',
      source: SOURCE_IDS.HILLSHADE_DEM,
      layout: { visibility: 'none' },
      paint: {
        'hillshade-exaggeration': 0.55,
        'hillshade-shadow-color': '#020617',
        'hillshade-highlight-color': '#f8fafc',
        'hillshade-accent-color': '#0f172a',
      },
    },
    // 4. World Overview Layer (Semantic Zoom 1 - 5.2)
    {
      id: LAYER_IDS.WORLD_PULSE,
      type: 'circle',
      source: SOURCE_IDS.WORLD_COUNTRIES,
      filter: ['==', ['get', 'status'], 'active'],
      maxzoom: 5.4,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 14, 4, 24, 5.2, 32],
        'circle-color': '#10b981',
        'circle-opacity': ['interpolate', ['linear'], ['zoom'], 1, 0.25, 4.3, 0.28, 5.2, 0],
        'circle-stroke-width': 1.5,
        'circle-stroke-color': '#34d399',
        'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 1, 0.7, 4.4, 0.6, 5.2, 0],
      },
    },
    {
      id: LAYER_IDS.WORLD_DOT,
      type: 'circle',
      source: SOURCE_IDS.WORLD_COUNTRIES,
      maxzoom: 5.4,
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          1,
          ['case', ['==', ['get', 'status'], 'active'], 7, 4],
          4.5,
          ['case', ['==', ['get', 'status'], 'active'], 11, 6],
        ],
        'circle-color': [
          'case',
          ['==', ['get', 'status'], 'active'],
          '#10b981',
          '#64748b',
        ],
        'circle-opacity': [
          'interpolate',
          ['linear'],
          ['zoom'],
          1,
          ['case', ['==', ['get', 'status'], 'active'], 0.95, 0.58],
          4.4,
          ['case', ['==', ['get', 'status'], 'active'], 0.9, 0.45],
          5.2,
          0,
        ],
        'circle-stroke-width': ['case', ['==', ['get', 'status'], 'active'], 2, 1],
        'circle-stroke-color': '#020617',
        'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 4.3, 0.9, 5.2, 0],
      },
    },
    {
      id: LAYER_IDS.WORLD_LABEL,
      type: 'symbol',
      source: SOURCE_IDS.WORLD_COUNTRIES,
      maxzoom: 5.2,
      layout: {
        'text-field': ['get', 'badgeLabel'],
        'text-font': fontStackBold,
        'text-size': ['case', ['==', ['get', 'status'], 'active'], 12.5, 10],
        'text-offset': [0, 1.35],
        'text-anchor': 'top',
        'symbol-sort-key': ['case', ['==', ['get', 'status'], 'active'], 0, 10],
      },
      paint: {
        'text-color': ['case', ['==', ['get', 'status'], 'active'], '#a7f3d0', '#cbd5e1'],
        'text-halo-color': 'rgba(2, 6, 23, 0.9)',
        'text-halo-width': 1.6,
        'text-opacity': [
          'interpolate',
          ['linear'],
          ['zoom'],
          1,
          ['case', ['==', ['get', 'status'], 'active'], 1, 0.72],
          4.3,
          ['case', ['==', ['get', 'status'], 'active'], 0.95, 0.55],
          5.1,
          0,
        ],
      },
    },
    // 5. Google Street View Coverage Overlay
    {
      id: LAYER_IDS.SV_COVERAGE,
      type: 'raster',
      source: SOURCE_IDS.SV_COVERAGE,
      layout: { visibility: 'none' },
      paint: {
        'raster-opacity': 0.85,
        'raster-contrast': 0.08,
        'raster-saturation': 0.15,
      },
    },
    // 6. Admin Level 1: Provinces (38 Provinsi)
    {
      id: LAYER_IDS.PROVINCES_FILL,
      type: 'fill',
      source: SOURCE_IDS.PROVINCES,
      minzoom: 3.8,
      paint: {
        'fill-color': [
          'case',
          ['boolean', ['feature-state', 'quizCorrect'], false],
          '#10b981',
          ['boolean', ['feature-state', 'quizWrong'], false],
          '#f43f5e',
          ['boolean', ['feature-state', 'selected'], false],
          '#38bdf8',
          ['boolean', ['feature-state', 'hover'], false],
          '#38bdf8',
          '#0f172a',
        ],
        'fill-opacity': [
          'case',
          ['boolean', ['feature-state', 'quizCorrect'], false],
          0.42,
          ['boolean', ['feature-state', 'quizWrong'], false],
          0.36,
          ['boolean', ['feature-state', 'selected'], false],
          0.22,
          ['boolean', ['feature-state', 'hover'], false],
          0.14,
          0.02,
        ],
      },
    },
    {
      id: LAYER_IDS.PROVINCES_LINE,
      type: 'line',
      source: SOURCE_IDS.PROVINCES,
      minzoom: 3.8,
      paint: {
        'line-color': [
          'case',
          ['boolean', ['feature-state', 'quizCorrect'], false],
          '#34d399',
          ['boolean', ['feature-state', 'selected'], false],
          '#38bdf8',
          ['boolean', ['feature-state', 'hover'], false],
          '#7dd3fc',
          '#475569',
        ],
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          4,
          [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            2.4,
            ['boolean', ['feature-state', 'hover'], false],
            1.8,
            0.9,
          ],
          8,
          [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            2.8,
            ['boolean', ['feature-state', 'hover'], false],
            2.2,
            1.6,
          ],
        ],
        'line-opacity': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          0.95,
          ['boolean', ['feature-state', 'hover'], false],
          0.9,
          0.72,
        ],
      },
    },
    // 7. Admin Level 2: Kabupatens & Kota (515 polygons)
    {
      id: LAYER_IDS.KABUPATENS_FILL,
      type: 'fill',
      source: SOURCE_IDS.KABUPATENS,
      layout: { visibility: 'none' },
      paint: {
        'fill-color': [
          'case',
          ['boolean', ['feature-state', 'quizCorrect'], false],
          '#10b981',
          ['boolean', ['feature-state', 'quizWrong'], false],
          '#f43f5e',
          ['boolean', ['feature-state', 'selected'], false],
          '#f59e0b',
          ['boolean', ['feature-state', 'hover'], false],
          '#fbbf24',
          '#1e293b',
        ],
        'fill-opacity': [
          'case',
          ['boolean', ['feature-state', 'quizCorrect'], false],
          0.48,
          ['boolean', ['feature-state', 'quizWrong'], false],
          0.4,
          ['boolean', ['feature-state', 'selected'], false],
          0.26,
          ['boolean', ['feature-state', 'hover'], false],
          0.16,
          0.02,
        ],
      },
    },
    {
      id: LAYER_IDS.KABUPATENS_LINE,
      type: 'line',
      source: SOURCE_IDS.KABUPATENS,
      layout: { visibility: 'none' },
      paint: {
        'line-color': [
          'case',
          ['boolean', ['feature-state', 'quizCorrect'], false],
          '#34d399',
          ['boolean', ['feature-state', 'selected'], false],
          '#fbbf24',
          ['boolean', ['feature-state', 'hover'], false],
          '#fcd34d',
          '#f59e0b',
        ],
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          5,
          [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            2.0,
            ['boolean', ['feature-state', 'hover'], false],
            1.4,
            0.45,
          ],
          10,
          [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            2.4,
            ['boolean', ['feature-state', 'hover'], false],
            1.8,
            1.2,
          ],
        ],
        'line-opacity': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          0.95,
          ['boolean', ['feature-state', 'hover'], false],
          0.85,
          0.55,
        ],
      },
    },
    // 8. GeoMeta Regional Polygons
    {
      id: LAYER_IDS.META_POLY_FILL,
      type: 'fill',
      source: SOURCE_IDS.META_POLYGONS,
      paint: {
        'fill-color': ['get', 'fillColor'],
        'fill-opacity': [
          'case',
          ['boolean', ['get', 'isSelected'], false],
          0.38,
          ['boolean', ['feature-state', 'hover'], false],
          0.32,
          0.2,
        ],
      },
    },
    {
      id: LAYER_IDS.META_POLY_LINE,
      type: 'line',
      source: SOURCE_IDS.META_POLYGONS,
      paint: {
        'line-color': ['get', 'color'],
        'line-width': [
          'case',
          ['boolean', ['get', 'isSelected'], false],
          3.2,
          ['boolean', ['feature-state', 'hover'], false],
          2.6,
          1.9,
        ],
        'line-opacity': 0.92,
      },
    },
    // 9. Hybrid Satellite Labels
    {
      id: LAYER_IDS.HYBRID_LABELS,
      type: 'raster',
      source: SOURCE_IDS.HYBRID_LABELS,
      layout: { visibility: 'none' },
      paint: { 'raster-opacity': 0.92 },
    },
    // 10. Administrative Labels
    {
      id: LAYER_IDS.PROVINCES_LABEL,
      type: 'symbol',
      source: SOURCE_IDS.PROVINCES_LABELS,
      minzoom: 4.7,
      maxzoom: 9.2,
      layout: {
        'text-field': ['upcase', ['get', 'name']],
        'text-font': fontStackBold,
        'text-size': ['interpolate', ['linear'], ['zoom'], 4.8, 9.5, 7, 12],
        'text-letter-spacing': 0.08,
        'text-max-width': 10,
        'text-allow-overlap': false,
      },
      paint: {
        'text-color': '#f1f5f9',
        'text-halo-color': 'rgba(2, 6, 23, 0.92)',
        'text-halo-width': 1.8,
        'text-opacity': ['interpolate', ['linear'], ['zoom'], 4.7, 0.25, 5.2, 0.9, 8.5, 0.8, 9.2, 0],
      },
    },
    {
      id: LAYER_IDS.KABUPATENS_LABEL,
      type: 'symbol',
      source: SOURCE_IDS.KABUPATENS_LABELS,
      minzoom: 7.2,
      layout: {
        visibility: 'none',
        'text-field': ['get', 'name'],
        'text-font': fontStack,
        'text-size': ['interpolate', ['linear'], ['zoom'], 7.2, 9.5, 10, 11.5],
        'text-max-width': 9,
        'text-allow-overlap': false,
      },
      paint: {
        'text-color': '#fef3c7',
        'text-halo-color': 'rgba(2, 6, 23, 0.94)',
        'text-halo-width': 1.6,
        'text-opacity': ['interpolate', ['linear'], ['zoom'], 7.2, 0.25, 7.8, 0.92],
      },
    },
    // 11. GeoMeta Spot Pins & Polygon Anchors
    {
      id: LAYER_IDS.META_PIN_HALO,
      type: 'circle',
      source: SOURCE_IDS.META_PINS,
      paint: {
        'circle-radius': [
          'case',
          ['boolean', ['get', 'isSelected'], false],
          18,
          ['==', ['get', 'importance'], 'must-know'],
          13,
          10,
        ],
        'circle-color': ['get', 'color'],
        'circle-opacity': [
          'case',
          ['boolean', ['get', 'isSelected'], false],
          0.35,
          ['boolean', ['feature-state', 'hover'], false],
          0.3,
          0.18,
        ],
      },
    },
    {
      id: LAYER_IDS.META_PIN_CIRCLE,
      type: 'circle',
      source: SOURCE_IDS.META_PINS,
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          4.5,
          [
            'case',
            ['boolean', ['get', 'isSelected'], false],
            8.5,
            ['boolean', ['feature-state', 'hover'], false],
            7.5,
            5.8,
          ],
          10,
          [
            'case',
            ['boolean', ['get', 'isSelected'], false],
            10,
            ['boolean', ['feature-state', 'hover'], false],
            9,
            8,
          ],
        ],
        'circle-color': ['get', 'color'],
        'circle-stroke-width': ['case', ['boolean', ['get', 'isSelected'], false], 2.5, 1.8],
        'circle-stroke-color': '#020617',
      },
    },
    {
      id: LAYER_IDS.META_PIN_LABEL,
      type: 'symbol',
      source: SOURCE_IDS.META_PINS,
      minzoom: 7.4,
      layout: {
        'text-field': ['get', 'title'],
        'text-font': fontStackBold,
        'text-size': 11,
        'text-offset': [0, 1.25],
        'text-anchor': 'top',
        'text-max-width': 12,
        'text-optional': true,
      },
      paint: {
        'text-color': '#f8fafc',
        'text-halo-color': 'rgba(2, 6, 23, 0.94)',
        'text-halo-width': 1.7,
      },
    },
    // 12. Quiz Feedback Layer (topmost)
    {
      id: LAYER_IDS.QUIZ_LINE,
      type: 'line',
      source: SOURCE_IDS.QUIZ_FEEDBACK,
      filter: ['==', ['geometry-type'], 'LineString'],
      paint: {
        'line-color': '#f8fafc',
        'line-width': 2.5,
        'line-dasharray': [2, 2],
        'line-opacity': 0.9,
      },
    },
    {
      id: LAYER_IDS.QUIZ_POINTS,
      type: 'circle',
      source: SOURCE_IDS.QUIZ_FEEDBACK,
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 7.5,
        'circle-color': ['case', ['==', ['get', 'kind'], 'target'], '#10b981', '#f43f5e'],
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ffffff',
      },
    },
  ];

  return {
    ...baseStyle,
    sources,
    layers: [...baseStyle.layers, ...overlayLayers],
  };
}
