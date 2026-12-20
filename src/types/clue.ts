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

export type ClueScope = 'local' | 'regional' | 'national';

export type ClueIconVariant =
  | 'savanna'
  | 'oil-palm'
  | 'rice-terraces'
  | 'volcano'
  | 'red-soil'
  | 'lontar-palm'
  | 'clay-roof'
  | 'minangkabau'
  | 'bali-temple'
  | 'toraja'
  | 'stilt-house'
  | 'sulawesi-house'
  | 'bollard'
  | 'bollard-yellow'
  | 'pln-concrete'
  | 'pln-metal'
  | 'road-markings'
  | 'kab-sign'
  | 'banner'
  | 'pertamina'
  | 'license-plate'
  | 'warung'
  | 'aksara-script'
  | 'google-car'
  | 'papua-cluster';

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

export interface ClueReferenceLink {
  label: string;
  url: string;
  kind?: 'streetview' | 'guide' | 'video' | 'map' | 'quiz' | 'doc';
}

export interface ClueSubPoint {
  title: string;
  detail: string;
}

export interface Clue {
  id: string;
  countryIso: string;
  title: string;
  shortLabel: string;
  subtitle?: string;
  technicalName?: string;
  category: ClueCategory;
  importance: ClueImportance;
  scope: ClueScope;
  iconVariant: ClueIconVariant;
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
  background?: string;
  globalContext?: string;
  subPoints?: ClueSubPoint[];
  proTips: string[];
  exceptions?: string;
  tags: string[];
  images: ClueImage[];
  streetViewUrl?: string;
  referenceLinks?: ClueReferenceLink[];
  sourceRef?: string;
  updatedAt?: string;
}
