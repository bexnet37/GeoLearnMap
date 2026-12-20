export type ClueCategory =
  | 'bollards'
  | 'vegetation'
  | 'architecture'
  | 'poles'
  | 'roads'
  | 'signs'
  | 'language'
  | 'coverage';

export type ClueImportance = 'must-know' | 'pro' | 'niche';

export interface ClueImage {
  url: string;
  caption: string;
  credit?: string;
  fallbackVariant?:
    | 'savanna'
    | 'oil-palm'
    | 'rice-terraces'
    | 'volcano'
    | 'red-soil'
    | 'clay-roof'
    | 'minangkabau'
    | 'bali-temple'
    | 'toraja'
    | 'stilt-house'
    | 'bollard'
    | 'pln-pole'
    | 'road-markings'
    | 'kab-sign'
    | 'banner'
    | 'pertamina'
    | 'license-plate'
    | 'google-car'
    | 'sulawesi-house'
    | 'java-street';
}

export type ClueGeometry =
  | { type: 'Point'; coordinates: [number, number] }
  | { type: 'Polygon'; coordinates: [number, number][][] }
  | { type: 'MultiPolygon'; coordinates: [number, number][][][] };

export interface Clue {
  id: string;
  countryIso: string;
  title: string;
  subtitle?: string;
  category: ClueCategory;
  importance: ClueImportance;
  minZoom: number;
  maxZoom?: number;
  geometry: ClueGeometry;
  focusPoint: [number, number];
  focusZoom?: number;
  regionLabel: string;
  islandGroup?: string;
  provinceIds?: string[];
  kabupatenIds?: string[];
  summary: string;
  proTips: string[];
  exceptions?: string;
  tags: string[];
  images: ClueImage[];
  streetViewUrl?: string;
  sourceRef?: string;
  updatedAt?: string;
}
