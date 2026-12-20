import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type maplibregl from 'maplibre-gl';
import { Compass, Minus, Plus } from 'lucide-react';
import {
  loadCountryDataset,
  type LoadedCountryDataset,
} from './data/countries/registry';
import { MapCanvas } from './map/MapCanvas';
import { analyzeSpot, type SpotCheckResult } from './map/spotCheck';
import { useMapStore } from './store/useMapStore';
import { useUiStore } from './store/useUiStore';
import { useUserStore } from './store/useUserStore';
import { TopHeader } from './components/layout/TopHeader';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal';
import { FilterDock } from './components/filters/FilterDock';
import { BasemapSwitcher } from './components/map/BasemapSwitcher';
import { SemanticZoomPill } from './components/map/SemanticZoomPill';
import { MapContextMenu } from './components/map/MapContextMenu';
import { CountryGuideView } from './components/guide/CountryGuideView';
import { ClueDetailDrawer } from './components/drawers/ClueDetailDrawer';
import { SpotCheckDrawer } from './components/drawers/SpotCheckDrawer';
import { CompareModal } from './components/modals/CompareModal';
import { ImageLightbox } from './components/modals/ImageLightbox';
import { TileSettingsModal } from './components/modals/TileSettingsModal';
import { ChampionTrainer } from './components/quiz/ChampionTrainer';

export default function App() {
  const [dataset, setDataset] = useState<LoadedCountryDataset | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [spotResult, setSpotResult] = useState<SpotCheckResult | null>(null);
  const [spotLoading, setSpotLoading] = useState(false);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);

  const activeCountryIso = useMapStore((s) => s.activeCountryIso);
  const activeCategories = useMapStore((s) => s.activeCategories);
  const importanceFilter = useMapStore((s) => s.importanceFilter);
  const selectedProvinceFilter = useMapStore((s) => s.selectedProvinceFilter);
  const onlyFavorites = useMapStore((s) => s.onlyFavorites);
  const enforceSemanticZoom = useMapStore((s) => s.enforceSemanticZoom);
  const showClueIcons = useMapStore((s) => s.showClueIcons);
  const zoom = useMapStore((s) => s.zoom);
  const bearing = useMapStore((s) => s.bearing);
  const selectedClueId = useMapStore((s) => s.selectedClueId);
  const requestFlyTo = useMapStore((s) => s.requestFlyTo);
  const setSpotCheckCoords = useMapStore((s) => s.setSpotCheckCoords);
  const setSpotCheckPickMode = useMapStore((s) => s.setSpotCheckPickMode);

  const favoriteClueIds = useUserStore((s) => s.favoriteClueIds);
  const appMode = useUiStore((s) => s.appMode);
  const countryGuideOpen = useUiStore((s) => s.countryGuideOpen);
  const spotCheckOpen = useUiStore((s) => s.spotCheckOpen);
  const setCountryGuideOpen = useUiStore((s) => s.setCountryGuideOpen);
  const setSpotCheckOpen = useUiStore((s) => s.setSpotCheckOpen);
  const toastMessage = useUiStore((s) => s.toastMessage);

  // Load active country dataset lazily
  useEffect(() => {
    let active = true;
    loadCountryDataset(activeCountryIso)
      .then((ds) => {
        if (active) setDataset(ds);
      })
      .catch((err) => {
        if (active) setLoadError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, [activeCountryIso]);

  const handleAnalyzeSpot = useCallback(
    async (
      coords: [number, number],
      hint?: { provinceId?: string; kabupatenId?: string },
    ) => {
      if (!dataset) return;
      setCountryGuideOpen(false);
      setSpotCheckOpen(true);
      setSpotCheckPickMode(false);
      setSpotCheckCoords(coords);
      setSpotLoading(true);
      try {
        const res = await analyzeSpot(coords, dataset, hint);
        setSpotResult(res);
      } finally {
        setSpotLoading(false);
      }
    },
    [dataset, setCountryGuideOpen, setSpotCheckOpen, setSpotCheckPickMode, setSpotCheckCoords],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        useUiStore.getState().setSearchModalOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        const ui = useUiStore.getState();
        const ms = useMapStore.getState();
        if (ui.lightbox) return ui.openLightbox(null);
        if (ui.compareModalOpen) return ui.setCompareModalOpen(false);
        if (ui.searchModalOpen) return ui.setSearchModalOpen(false);
        if (ui.tileSettingsOpen) return ui.setTileSettingsOpen(false);
        if (ui.countryGuideOpen) return ui.setCountryGuideOpen(false);
        if (ms.contextMenu) return ms.setContextMenu(null);
        if (ms.spotCheckPickMode) return ms.setSpotCheckPickMode(false);
        ms.selectClue(null);
        return;
      }

      if (isInput || useUiStore.getState().countryGuideOpen) return;

      const k = e.key.toLowerCase();
      if (k === 's') {
        useMapStore.getState().toggleSvCoverage();
      } else if (k === 't') {
        useMapStore.getState().toggleTerrain3D();
      } else if (k === 'p') {
        useMapStore.getState().toggleProvinces();
      } else if (k === 'k') {
        useMapStore.getState().toggleKabupatens();
      } else if (k === 'm') {
        const cur = useMapStore.getState().basemap;
        useMapStore.getState().setBasemap(cur === 'standard' ? 'satellite' : 'standard');
      } else if (k === '/') {
        e.preventDefault();
        useUiStore.getState().setSearchModalOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const visibleClueCount = useMemo(() => {
    if (!dataset || !showClueIcons) return 0;
    const zoomBucket = Math.floor(zoom * 2) / 2;
    return dataset.clues.filter((clue) => {
      if (clue.id === selectedClueId) return true;
      if (!activeCategories.includes(clue.category)) return false;
      if (importanceFilter !== 'all' && clue.importance !== importanceFilter) return false;
      if (onlyFavorites && !favoriteClueIds.includes(clue.id)) return false;
      if (
        selectedProvinceFilter &&
        clue.scope !== 'national' &&
        !(clue.provinceIds || []).includes(selectedProvinceFilter)
      ) {
        return false;
      }
      if (enforceSemanticZoom && !selectedProvinceFilter && zoomBucket < clue.minZoom) {
        return false;
      }
      return true;
    }).length;
  }, [
    dataset,
    showClueIcons,
    zoom,
    selectedClueId,
    activeCategories,
    importanceFilter,
    selectedProvinceFilter,
    onlyFavorites,
    favoriteClueIds,
    enforceSemanticZoom,
  ]);

  if (loadError) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 p-6 text-center text-sm text-rose-300">
        Fehler beim Laden der GeoMeta-Daten: {loadError}
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-950 text-slate-300">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
        <p className="font-display text-sm tracking-wide">
          Lade GeoMeta Atlas & Indonesien-Grenzen...
        </p>
      </div>
    );
  }

  const handleTogglePitch3D = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const is3D = map.getPitch() > 18;
    map.easeTo({ pitch: is3D ? 0 : 52, duration: 650 });
  };

  const handleZoomIn = () => mapInstanceRef.current?.zoomIn({ duration: 260 });
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut({ duration: 260 });
  const handleResetNorth = () =>
    mapInstanceRef.current?.easeTo({ bearing: 0, pitch: 0, duration: 500 });

  const leftDrawerOpen = spotCheckOpen || countryGuideOpen;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      {/* 100% Viewport Interactive MapLibre GL Canvas + Freestanding Illustrated Icons */}
      <MapCanvas
        dataset={dataset}
        onMapReady={(map) => {
          mapInstanceRef.current = map;
        }}
        onSpotCheckSelect={handleAnalyzeSpot}
      />

      {/* Top Navigation Bar */}
      <TopHeader
        meta={dataset.meta}
        clueCount={dataset.clues.length}
        provinceCount={dataset.adminIndex.provinceCount}
        kabupatenCount={dataset.adminIndex.kabupatenCount}
      />

      {/* Floating Filter Dock (Explore Mode only, hidden while left drawer or guide is open) */}
      {appMode === 'explore' && !leftDrawerOpen && (
        <div
          className={`pointer-events-none fixed left-3 top-[4.5rem] z-20 transition-all ${
            selectedClueId ? 'max-w-[calc(100vw-26rem)]' : ''
          }`}
        >
          <FilterDock
            clues={dataset.clues}
            provinces={dataset.adminIndex.provinces}
          />
        </div>
      )}

      {/* Fullscreen Country Guide (Plonk-It-Style — Map stays mounted underneath!) */}
      <CountryGuideView dataset={dataset} />

      {/* Left Slide-Over: Post-Game Spot-Check */}
      <SpotCheckDrawer
        dataset={dataset}
        result={spotResult}
        loading={spotLoading}
        onAnalyzeCoords={(coords) => handleAnalyzeSpot(coords)}
      />

      {/* Right Slide-Over: Enriched Clue Details + Mini-Map + Street View CTA */}
      <ClueDetailDrawer clues={dataset.clues} />

      {/* Champion Trainer Quiz HUD / Setup / Summary */}
      <ChampionTrainer dataset={dataset} />

      {/* Bottom-Left: Basemap, Street View Coverage (Official/All + Click-to-Open) & 3D Terrain */}
      <div className="pointer-events-none fixed bottom-3 left-3 z-20">
        <BasemapSwitcher onTogglePitch3D={handleTogglePitch3D} />
      </div>

      {/* Bottom-Center: Semantic Zoom Tier Indicator */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 hidden -translate-x-1/2 md:block">
        <SemanticZoomPill
          visibleClueCount={visibleClueCount}
          totalClueCount={dataset.clues.length}
          onFlyWorld={() => requestFlyTo({ center: [22, 18], zoom: 2.1, pitch: 0 })}
          onFlyIndonesia={() =>
            requestFlyTo({
              center: dataset.meta.defaultCenter,
              zoom: dataset.meta.defaultZoom,
              pitch: 0,
            })
          }
        />
      </div>

      {/* Bottom-Right: Tactical Zoom & Compass Controls */}
      <div
        className={`pointer-events-none fixed bottom-10 z-20 flex flex-col gap-1.5 transition-all ${
          selectedClueId && appMode === 'explore' ? 'right-[25.5rem]' : 'right-3'
        }`}
      >
        <div className="glass-panel pointer-events-auto flex flex-col overflow-hidden rounded-xl">
          <button
            type="button"
            onClick={handleZoomIn}
            className="flex h-8 w-8 items-center justify-center text-slate-200 transition hover:bg-white/10 hover:text-white cursor-pointer"
            title="Hineinzoomen"
            aria-label="Hineinzoomen"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            type="button"
            onClick={handleZoomOut}
            className="flex h-8 w-8 items-center justify-center text-slate-200 transition hover:bg-white/10 hover:text-white cursor-pointer"
            title="Herauszoomen"
            aria-label="Herauszoomen"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            type="button"
            onClick={handleResetNorth}
            className="flex h-8 w-8 items-center justify-center text-slate-200 transition hover:bg-white/10 hover:text-white cursor-pointer"
            title="Norden ausrichten (2D Reset)"
            aria-label="Norden ausrichten"
          >
            <Compass
              className="h-4 w-4 transition-transform"
              style={{ transform: `rotate(${-bearing}deg)` }}
            />
          </button>
        </div>
      </div>

      {/* Right-Click Context Menu */}
      <MapContextMenu onAnalyzeHere={(coords) => handleAnalyzeSpot(coords)} />

      {/* Toast Feedback Banner */}
      {toastMessage && (
        <div className="pointer-events-none fixed bottom-16 left-1/2 z-40 -translate-x-1/2">
          <div className="glass-panel-strong animate-fade-scale rounded-full px-4 py-2 text-xs font-medium text-emerald-200">
            {toastMessage}
          </div>
        </div>
      )}

      {/* Modals */}
      <GlobalSearchModal dataset={dataset} />
      <CompareModal clues={dataset.clues} />
      <ImageLightbox />
      <TileSettingsModal />
    </main>
  );
}
