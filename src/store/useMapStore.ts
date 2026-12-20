import { create } from 'zustand';
import { ALL_CATEGORY_IDS } from '../data/categories';
import type { ClueCategory, ClueImportance } from '../types/clue';
import type {
  BasemapType,
  FlyToRequest,
  MapContextMenuState,
  SemanticZoomTier,
  SvCoverageMode,
  TileHealthStatus,
} from '../types/map';

/**
 * Official-Only Google Street View coverage tiles (cc=1e2 only):
 * Excludes unofficial photospheres (1e3) and user blue lines / Ari (1e10),
 * so countries like China are not cluttered with non-GeoGuessr photospheres.
 */
export const SV_TILE_URL_OFFICIAL =
  'https://maps.googleapis.com/maps/vt?pb=!1m7!8m6!1m3!1i{z}!2i{x}!3i{y}!2i9!3x1!2m8!1e2!2ssvv!4m2!1scc!2s*211m3*211e2*212b1*213e2*212b1*214b1!4m2!1ssvl!2s*211b0*212b1!3m8!2sen!3sus!5e1105!12m4!1e68!2m2!1sset!2sRoadmap!4e0!5m4!1e0!8m2!1e1!1e1!6m6!1e12!2i2!11e0!39b0!44e0!50e0';

/**
 * Official + Unofficial / Photospheres coverage tiles (cc=1e2 + 1e3 + 1e10):
 * Shows official Street View roads plus user-contributed photospheres and unofficial coverage.
 */
export const SV_TILE_URL_ALL =
  'https://maps.googleapis.com/maps/vt?pb=!1m7!8m6!1m3!1i{z}!2i{x}!3i{y}!2i9!3x1!2m8!1e2!2ssvv!4m2!1scc!2s*211m3*211e2*212b1*213e2*211m3*211e3*212b1*213e2*211m3*211e10*212b1*213e2*212b1*214b1!4m2!1ssvl!2s*211b0*212b1!3m8!2sen!3sus!5e1105!12m4!1e68!2m2!1sset!2sRoadmap!4e0!5m4!1e0!8m2!1e1!1e1!6m6!1e12!2i2!11e0!39b0!44e0!50e0';

export const DEFAULT_SV_TILE_URL = SV_TILE_URL_OFFICIAL;

export function resolveSvTileUrl(
  mode: SvCoverageMode,
  customTileUrl: string | null,
): string {
  if (customTileUrl && customTileUrl.trim().length > 0) {
    return customTileUrl.trim();
  }
  return mode === 'official' ? SV_TILE_URL_OFFICIAL : SV_TILE_URL_ALL;
}

export function zoomToSemanticTier(zoom: number): SemanticZoomTier {
  if (zoom < 4.5) return 'world';
  if (zoom < 6.5) return 'country';
  if (zoom < 9.5) return 'region';
  return 'local';
}

interface MapStoreState {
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
  svCoverageMode: SvCoverageMode;
  svClickToOpen: boolean;
  svOpacity: number;
  svBoost: boolean;
  customSvTileUrl: string | null;
  tileHealth: TileHealthStatus;
  toggleSvCoverage: () => void;
  setSvCoverage: (enabled: boolean) => void;
  setSvCoverageMode: (mode: SvCoverageMode) => void;
  toggleSvClickToOpen: () => void;
  setSvOpacity: (opacity: number) => void;
  toggleSvBoost: () => void;
  setCustomSvTileUrl: (url: string | null) => void;
  setTileHealth: (patch: Partial<TileHealthStatus>) => void;

  // Administrative & Icon layers
  showProvinces: boolean;
  showKabupatens: boolean;
  showClueIcons: boolean;
  enforceSemanticZoom: boolean;
  toggleProvinces: () => void;
  setShowProvinces: (v: boolean) => void;
  toggleKabupatens: () => void;
  setShowKabupatens: (v: boolean) => void;
  toggleClueIcons: () => void;
  toggleSemanticZoom: () => void;

  // Clue & Region filters
  activeCategories: ClueCategory[];
  importanceFilter: ClueImportance | 'all';
  selectedProvinceFilter: string | null;
  onlyFavorites: boolean;
  toggleCategory: (cat: ClueCategory) => void;
  setAllCategories: () => void;
  clearCategories: () => void;
  setImportanceFilter: (imp: ClueImportance | 'all') => void;
  setSelectedProvinceFilter: (provinceId: string | null) => void;
  toggleOnlyFavorites: () => void;

  // Selections, Spot-Check & Context Menu
  selectedClueId: string | null;
  selectedAdminId: string | null;
  selectedAdminLevel: 1 | 2 | null;
  spotCheckPickMode: boolean;
  spotCheckCoords: [number, number] | null;
  contextMenu: MapContextMenuState | null;
  selectClue: (id: string | null) => void;
  selectAdmin: (id: string | null, level: 1 | 2 | null) => void;
  setSpotCheckPickMode: (active: boolean) => void;
  setSpotCheckCoords: (coords: [number, number] | null) => void;
  setContextMenu: (menu: MapContextMenuState | null) => void;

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
      zoom: Number.isFinite(zoom) ? zoom : 5.1,
      pitch: Number.isFinite(pitch) ? pitch : 0,
      bearing: Number.isFinite(bearing) ? bearing : 0,
      semanticTier: zoomToSemanticTier(Number.isFinite(zoom) ? zoom : 5.1),
    }),

  basemap: 'standard',
  hybridLabels: true,
  terrain3D: false,
  setBasemap: (basemap) => set({ basemap }),
  toggleHybridLabels: () => set((s) => ({ hybridLabels: !s.hybridLabels })),
  toggleTerrain3D: () => set((s) => ({ terrain3D: !s.terrain3D })),
  setTerrain3D: (enabled) => set({ terrain3D: enabled }),

  svCoverage: false,
  svCoverageMode: 'official',
  svClickToOpen: true,
  svOpacity: 0.85,
  svBoost: false,
  customSvTileUrl: null,
  tileHealth: { svCoverage: 'idle' },
  toggleSvCoverage: () => set((s) => ({ svCoverage: !s.svCoverage })),
  setSvCoverage: (enabled) => set({ svCoverage: enabled }),
  setSvCoverageMode: (mode) =>
    set({
      svCoverageMode: mode,
      customSvTileUrl: null,
      tileHealth: { svCoverage: 'idle' },
    }),
  toggleSvClickToOpen: () => set((s) => ({ svClickToOpen: !s.svClickToOpen })),
  setSvOpacity: (opacity) => set({ svOpacity: Math.max(0.15, Math.min(1, opacity)) }),
  toggleSvBoost: () => set((s) => ({ svBoost: !s.svBoost })),
  setCustomSvTileUrl: (url) =>
    set({
      customSvTileUrl: url && url.trim() ? url.trim() : null,
      tileHealth: { svCoverage: 'idle' },
    }),
  setTileHealth: (patch) =>
    set((s) => ({ tileHealth: { ...s.tileHealth, ...patch } })),

  showProvinces: true,
  showKabupatens: false,
  showClueIcons: true,
  enforceSemanticZoom: true,
  toggleProvinces: () => set((s) => ({ showProvinces: !s.showProvinces })),
  setShowProvinces: (v) => set({ showProvinces: v }),
  toggleKabupatens: () => set((s) => ({ showKabupatens: !s.showKabupatens })),
  setShowKabupatens: (v) => set({ showKabupatens: v }),
  toggleClueIcons: () => set((s) => ({ showClueIcons: !s.showClueIcons })),
  toggleSemanticZoom: () => set((s) => ({ enforceSemanticZoom: !s.enforceSemanticZoom })),

  activeCategories: [...ALL_CATEGORY_IDS],
  importanceFilter: 'all',
  selectedProvinceFilter: null,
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
  setSelectedProvinceFilter: (provinceId) => set({ selectedProvinceFilter: provinceId }),
  toggleOnlyFavorites: () => set((s) => ({ onlyFavorites: !s.onlyFavorites })),

  selectedClueId: null,
  selectedAdminId: null,
  selectedAdminLevel: null,
  spotCheckPickMode: false,
  spotCheckCoords: null,
  contextMenu: null,
  selectClue: (id) => set({ selectedClueId: id }),
  selectAdmin: (id, level) => set({ selectedAdminId: id, selectedAdminLevel: level }),
  setSpotCheckPickMode: (active) => set({ spotCheckPickMode: active }),
  setSpotCheckCoords: (coords) => set({ spotCheckCoords: coords }),
  setContextMenu: (menu) => set({ contextMenu: menu }),

  flyToRequest: null,
  requestFlyTo: (req) =>
    set({
      flyToRequest: {
        ...req,
        nonce: Date.now() + Math.random(),
      },
    }),
}));
