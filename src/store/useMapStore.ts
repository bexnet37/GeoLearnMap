import { create } from 'zustand';
import { ALL_CATEGORY_IDS } from '../data/categories';
import type { ClueCategory, ClueImportance } from '../types/clue';
import type {
  BasemapType,
  FlyToRequest,
  HoveredFeatureInfo,
  SemanticZoomTier,
  TileHealthStatus,
} from '../types/map';

export const DEFAULT_SV_TILE_URL =
  'https://mts1.google.com/vt?lyrs=svv|cb_client:apiv3&style=40,18&x={x}&y={y}&z={z}';

export function zoomToSemanticTier(zoom: number): SemanticZoomTier {
  if (zoom < 4.5) return 'world';
  if (zoom < 6.5) return 'country';
  if (zoom < 9.5) return 'region';
  return 'local';
}

interface MapStoreState {
  // Active country
  activeCountryIso: string;
  setActiveCountryIso: (iso: string) => void;

  // Camera telemetry
  zoom: number;
  pitch: number;
  bearing: number;
  semanticTier: SemanticZoomTier;
  setCameraState: (zoom: number, pitch: number, bearing: number) => void;

  // Basemap & Terrain
  basemap: BasemapType;
  hybridLabels: boolean;
  terrain3D: boolean;
  setBasemap: (basemap: BasemapType) => void;
  toggleHybridLabels: () => void;
  toggleTerrain3D: () => void;
  setTerrain3D: (enabled: boolean) => void;

  // Street View Coverage overlay
  svCoverage: boolean;
  svOpacity: number;
  svBoost: boolean;
  svTileUrl: string;
  tileHealth: TileHealthStatus;
  toggleSvCoverage: () => void;
  setSvCoverage: (enabled: boolean) => void;
  setSvOpacity: (opacity: number) => void;
  toggleSvBoost: () => void;
  setSvTileUrl: (url: string) => void;
  setTileHealth: (patch: Partial<TileHealthStatus>) => void;

  // Administrative & GeoMeta layers
  showProvinces: boolean;
  showKabupatens: boolean;
  showMetaPolygons: boolean;
  showMetaPins: boolean;
  enforceSemanticZoom: boolean;
  toggleProvinces: () => void;
  setShowProvinces: (v: boolean) => void;
  toggleKabupatens: () => void;
  setShowKabupatens: (v: boolean) => void;
  toggleMetaPolygons: () => void;
  toggleMetaPins: () => void;
  toggleSemanticZoom: () => void;

  // Clue filters
  activeCategories: ClueCategory[];
  importanceFilter: ClueImportance | 'all';
  onlyFavorites: boolean;
  toggleCategory: (cat: ClueCategory) => void;
  setAllCategories: () => void;
  clearCategories: () => void;
  setImportanceFilter: (imp: ClueImportance | 'all') => void;
  toggleOnlyFavorites: () => void;

  // Selections & Hover
  selectedClueId: string | null;
  selectedAdminId: string | null;
  selectedAdminLevel: 1 | 2 | null;
  hoveredFeature: HoveredFeatureInfo | null;
  selectClue: (id: string | null) => void;
  selectAdmin: (id: string | null, level: 1 | 2 | null) => void;
  setHoveredFeature: (info: HoveredFeatureInfo | null) => void;

  // Imperative camera requests
  flyToRequest: FlyToRequest | null;
  requestFlyTo: (req: Omit<FlyToRequest, 'nonce'>) => void;
}

export const useMapStore = create<MapStoreState>((set) => ({
  activeCountryIso: 'id',
  setActiveCountryIso: (iso) => set({ activeCountryIso: iso }),

  zoom: 5.1,
  pitch: 0,
  bearing: 0,
  semanticTier: zoomToSemanticTier(5.1),
  setCameraState: (zoom, pitch, bearing) =>
    set({
      zoom,
      pitch,
      bearing,
      semanticTier: zoomToSemanticTier(zoom),
    }),

  basemap: 'standard',
  hybridLabels: true,
  terrain3D: false,
  setBasemap: (basemap) => set({ basemap }),
  toggleHybridLabels: () => set((s) => ({ hybridLabels: !s.hybridLabels })),
  toggleTerrain3D: () => set((s) => ({ terrain3D: !s.terrain3D })),
  setTerrain3D: (enabled) => set({ terrain3D: enabled }),

  svCoverage: false,
  svOpacity: 0.85,
  svBoost: false,
  svTileUrl: DEFAULT_SV_TILE_URL,
  tileHealth: { svCoverage: 'idle' },
  toggleSvCoverage: () => set((s) => ({ svCoverage: !s.svCoverage })),
  setSvCoverage: (enabled) => set({ svCoverage: enabled }),
  setSvOpacity: (opacity) => set({ svOpacity: Math.max(0.15, Math.min(1, opacity)) }),
  toggleSvBoost: () => set((s) => ({ svBoost: !s.svBoost })),
  setSvTileUrl: (url) =>
    set({
      svTileUrl: url.trim() || DEFAULT_SV_TILE_URL,
      tileHealth: { svCoverage: 'idle' },
    }),
  setTileHealth: (patch) =>
    set((s) => ({ tileHealth: { ...s.tileHealth, ...patch } })),

  showProvinces: true,
  showKabupatens: false,
  showMetaPolygons: true,
  showMetaPins: true,
  enforceSemanticZoom: true,
  toggleProvinces: () => set((s) => ({ showProvinces: !s.showProvinces })),
  setShowProvinces: (v) => set({ showProvinces: v }),
  toggleKabupatens: () => set((s) => ({ showKabupatens: !s.showKabupatens })),
  setShowKabupatens: (v) => set({ showKabupatens: v }),
  toggleMetaPolygons: () => set((s) => ({ showMetaPolygons: !s.showMetaPolygons })),
  toggleMetaPins: () => set((s) => ({ showMetaPins: !s.showMetaPins })),
  toggleSemanticZoom: () => set((s) => ({ enforceSemanticZoom: !s.enforceSemanticZoom })),

  activeCategories: [...ALL_CATEGORY_IDS],
  importanceFilter: 'all',
  onlyFavorites: false,
  toggleCategory: (cat) =>
    set((s) => {
      const exists = s.activeCategories.includes(cat);
      return {
        activeCategories: exists
          ? s.activeCategories.filter((c) => c !== cat)
          : [...s.activeCategories, cat],
      };
    }),
  setAllCategories: () => set({ activeCategories: [...ALL_CATEGORY_IDS] }),
  clearCategories: () => set({ activeCategories: [] }),
  setImportanceFilter: (imp) => set({ importanceFilter: imp }),
  toggleOnlyFavorites: () => set((s) => ({ onlyFavorites: !s.onlyFavorites })),

  selectedClueId: null,
  selectedAdminId: null,
  selectedAdminLevel: null,
  hoveredFeature: null,
  selectClue: (id) => set({ selectedClueId: id }),
  selectAdmin: (id, level) => set({ selectedAdminId: id, selectedAdminLevel: level }),
  setHoveredFeature: (info) => set({ hoveredFeature: info }),

  flyToRequest: null,
  requestFlyTo: (req) =>
    set({
      flyToRequest: {
        ...req,
        nonce: Date.now() + Math.random(),
      },
    }),
}));
