import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { CATEGORY_MAP } from '../data/categories';
import type { LoadedCountryDataset } from '../data/countries/registry';
import { WORLD_COUNTRIES } from '../data/countries/registry';
import { resolveSvTileUrl, useMapStore } from '../store/useMapStore';
import { useQuizStore } from '../store/useQuizStore';
import { useUiStore } from '../store/useUiStore';
import { useUserStore } from '../store/useUserStore';
import type { Clue } from '../types/clue';
import { ClueMarkersOverlay } from '../components/map/ClueMarkersOverlay';
import { calculateQuizScore, haversineKm, pointInClueGeometry } from './geoUtils';
import { createUnifiedMapStyle, LAYER_IDS, SOURCE_IDS } from './styleBuilder';

interface MapCanvasProps {
  dataset: LoadedCountryDataset;
  onMapReady?: (map: maplibregl.Map) => void;
  onSpotCheckSelect?: (
    coords: [number, number],
    hint?: { provinceId?: string; kabupatenId?: string },
  ) => void;
}

export function MapCanvas({ dataset, onMapReady, onSpotCheckSelect }: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapInstanceState, setMapInstanceState] = useState<maplibregl.Map | null>(null);
  const [styleLoaded, setStyleLoaded] = useState(false);

  const baseSymbolLayerIdsRef = useRef<string[]>([]);
  const hoveredRef = useRef<{ source: string; id: number } | null>(null);
  const selectedAdminRef = useRef<{ source: string; id: number } | null>(null);
  const quizHighlightRef = useRef<Array<{ source: string; id: number }>>([]);
  const lastSvTileUrlRef = useRef<string>('');
  const onSpotCheckSelectRef = useRef(onSpotCheckSelect);
  onSpotCheckSelectRef.current = onSpotCheckSelect;

  const {
    basemap,
    hybridLabels,
    terrain3D,
    svCoverage,
    svCoverageMode,
    svOpacity,
    svBoost,
    customSvTileUrl,
    showProvinces,
    showKabupatens,
    showClueIcons,
    enforceSemanticZoom,
    activeCategories,
    importanceFilter,
    selectedProvinceFilter,
    onlyFavorites,
    selectedClueId,
    selectedAdminId,
    selectedAdminLevel,
    spotCheckPickMode,
    spotCheckCoords,
    zoom,
    flyToRequest,
    setCameraState,
    selectClue,
    selectAdmin,
    setSpotCheckPickMode,
    setContextMenu,
    requestFlyTo,
    setTileHealth,
  } = useMapStore();

  const effectiveSvTileUrl = resolveSvTileUrl(svCoverageMode, customSvTileUrl);
  const favoriteClueIds = useUserStore((s) => s.favoriteClueIds);
  const appMode = useUiStore((s) => s.appMode);
  const showToast = useUiStore((s) => s.showToast);

  const quizPhase = useQuizStore((s) => s.phase);
  const quizMode = useQuizStore((s) => s.mode);
  const quizQuestions = useQuizStore((s) => s.questions);
  const quizIndex = useQuizStore((s) => s.currentIndex);
  const quizLastAttempt = useQuizStore((s) => s.lastAttempt);
  const submitAttempt = useQuizStore((s) => s.submitAttempt);

  const zoomBucket = Math.floor(zoom * 2) / 2;

  const visibleClues = useMemo(() => {
    // Anti-spoiler: Hide all clue icons during active quiz playing!
    if (appMode === 'quiz') {
      if (quizPhase === 'feedback' && quizMode === 'meta-guess') {
        const currentQ = quizQuestions[quizIndex];
        if (currentQ?.clueId) {
          return dataset.clues.filter((c) => c.id === currentQ.clueId);
        }
      }
      return [];
    }

    if (!showClueIcons) return [];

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
      // If user explicitly filters by a province, show all matching clues regardless of minZoom
      if (enforceSemanticZoom && !selectedProvinceFilter && zoomBucket < clue.minZoom) {
        return false;
      }
      return true;
    });
  }, [
    appMode,
    quizPhase,
    quizMode,
    quizQuestions,
    quizIndex,
    showClueIcons,
    dataset.clues,
    selectedClueId,
    activeCategories,
    importanceFilter,
    selectedProvinceFilter,
    onlyFavorites,
    favoriteClueIds,
    enforceSemanticZoom,
    zoomBucket,
  ]);

  const handleSelectClueFromMarker = useCallback(
    (clue: Clue) => {
      const state = useMapStore.getState();
      setContextMenu(null);
      selectClue(clue.id);
      requestFlyTo({
        center: clue.focusPoint,
        zoom: Math.max(state.zoom, Math.min(clue.focusZoom || 7.2, 8.2)),
        duration: 850,
      });
    },
    [selectClue, requestFlyTo, setContextMenu],
  );

  // 1. Initialize MapLibre GL JS instance once
  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;
    let mapInstance: maplibregl.Map | null = null;

    const init = async () => {
      const s = useMapStore.getState();
      const initialSvUrl = resolveSvTileUrl(s.svCoverageMode, s.customSvTileUrl);
      lastSvTileUrlRef.current = initialSvUrl;

      const { style, baseSymbolLayerIds } = await createUnifiedMapStyle({
        worldCountries: WORLD_COUNTRIES,
        provincesGeoJsonUrl: dataset.provincesGeoJsonUrl,
        kabupatensGeoJsonUrl: dataset.kabupatensGeoJsonUrl,
        adminIndex: dataset.adminIndex,
        svTileUrl: initialSvUrl,
      });

      if (cancelled || !containerRef.current) return;
      baseSymbolLayerIdsRef.current = baseSymbolLayerIds;

      mapInstance = new maplibregl.Map({
        container: containerRef.current,
        style,
        center: dataset.meta.defaultCenter,
        zoom: dataset.meta.defaultZoom,
        minZoom: 1.5,
        maxZoom: 18,
        pitch: 0,
        maxPitch: 68,
        attributionControl: false,
      });

      mapInstance.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        'bottom-right',
      );

      mapRef.current = mapInstance;

      mapInstance.on('load', () => {
        if (cancelled || !mapInstance) return;
        setMapInstanceState(mapInstance);
        setStyleLoaded(true);
        setCameraState(
          mapInstance.getZoom(),
          mapInstance.getPitch(),
          mapInstance.getBearing(),
        );
        onMapReady?.(mapInstance);
      });

      mapInstance.on('moveend', () => {
        if (!mapInstance) return;
        setCameraState(
          mapInstance.getZoom(),
          mapInstance.getPitch(),
          mapInstance.getBearing(),
        );
      });

      mapInstance.on('zoom', () => {
        if (!mapInstance) return;
        const z = mapInstance.getZoom();
        const prevZ = useMapStore.getState().zoom;
        if (Number.isFinite(z) && Math.abs(z - prevZ) >= 0.15) {
          setCameraState(z, mapInstance.getPitch(), mapInstance.getBearing());
        }
      });

      mapInstance.on('error', (evt) => {
        const sourceId = (evt as { sourceId?: string }).sourceId;
        if (sourceId === SOURCE_IDS.SV_COVERAGE) {
          setTileHealth({
            svCoverage: 'error',
            svLastError:
              evt.error?.message ||
              'Street-View-Tiles wurden blockiert oder sind nicht erreichbar.',
          });
        }
      });

      mapInstance.on('sourcedata', (evt) => {
        if (evt.sourceId === SOURCE_IDS.SV_COVERAGE && evt.isSourceLoaded) {
          const cur = useMapStore.getState().tileHealth.svCoverage;
          if (cur !== 'ok') {
            setTileHealth({ svCoverage: 'ok', svLastError: undefined });
          }
        }
      });

      // Right-click context menu for instant Spot-Check or Street View
      mapInstance.on('contextmenu', (e) => {
        e.preventDefault();
        if (useUiStore.getState().appMode === 'quiz') return;
        useMapStore.getState().setContextMenu({
          x: e.point.x,
          y: e.point.y,
          lngLat: [e.lngLat.lng, e.lngLat.lat],
        });
      });

      // High-performance GPU hover highlighting for Provinces & Kabupatens ONLY (no mouse tooltip box!)
      mapInstance.on('mousemove', (e) => {
        if (!mapInstance) return;
        const state = useMapStore.getState();
        const ui = useUiStore.getState();
        const quiz = useQuizStore.getState();

        const queryLayers: string[] = [];
        if (ui.appMode === 'explore') {
          if (state.zoom < 5.3) queryLayers.push(LAYER_IDS.WORLD_DOT);
          if (state.showKabupatens) queryLayers.push(LAYER_IDS.KABUPATENS_FILL);
          if (state.showProvinces) queryLayers.push(LAYER_IDS.PROVINCES_FILL);
        } else if (quiz.phase === 'playing') {
          if (quiz.mode === 'kabupaten-drill') queryLayers.push(LAYER_IDS.KABUPATENS_FILL);
          else if (quiz.mode === 'province-drill') queryLayers.push(LAYER_IDS.PROVINCES_FILL);
        }

        const existingLayers = queryLayers.filter((id) => mapInstance?.getLayer(id));
        const features =
          existingLayers.length > 0
            ? mapInstance.queryRenderedFeatures(e.point, { layers: existingLayers })
            : [];

        // Clear previous GPU hover state
        if (hoveredRef.current) {
          try {
            mapInstance.setFeatureState(
              { source: hoveredRef.current.source, id: hoveredRef.current.id },
              { hover: false },
            );
          } catch {
            // ignore
          }
          hoveredRef.current = null;
        }

        const top = features[0];
        const isCrosshair =
          (ui.appMode === 'quiz' && quiz.phase === 'playing') ||
          state.spotCheckPickMode ||
          (ui.appMode === 'explore' && state.svCoverage && state.svClickToOpen);

        if (!top) {
          mapInstance.getCanvas().style.cursor = isCrosshair ? 'crosshair' : '';
          return;
        }

        mapInstance.getCanvas().style.cursor = isCrosshair ? 'crosshair' : 'pointer';

        if (typeof top.id === 'number' && top.source) {
          try {
            mapInstance.setFeatureState(
              { source: top.source, id: top.id },
              { hover: true },
            );
            hoveredRef.current = { source: top.source, id: top.id };
          } catch {
            // ignore
          }
        }
      });

      mapInstance.on('mouseleave', () => {
        if (hoveredRef.current && mapInstance) {
          try {
            mapInstance.setFeatureState(
              { source: hoveredRef.current.source, id: hoveredRef.current.id },
              { hover: false },
            );
          } catch {
            // ignore
          }
          hoveredRef.current = null;
        }
      });

      // Click handler (Explore + Spot-Check + Click-to-Open Street View + Quiz)
      mapInstance.on('click', (e) => {
        if (!mapInstance) return;
        const ui = useUiStore.getState();
        const quiz = useQuizStore.getState();
        const state = useMapStore.getState();

        if (state.contextMenu) {
          state.setContextMenu(null);
        }

        const clickedPt: [number, number] = [e.lngLat.lng, e.lngLat.lat];

        // === QUIZ MODE CLICK ===
        if (ui.appMode === 'quiz') {
          if (quiz.phase !== 'playing') return;
          const question = quiz.questions[quiz.currentIndex];
          if (!question) return;

          if (question.mode === 'province-drill' && mapInstance.getLayer(LAYER_IDS.PROVINCES_FILL)) {
            const hits = mapInstance.queryRenderedFeatures(e.point, {
              layers: [LAYER_IDS.PROVINCES_FILL],
            });
            const hit = hits[0];
            const clickedId = hit?.properties?.id ? String(hit.properties.id) : undefined;
            const clickedName = hit?.properties?.name ? String(hit.properties.name) : undefined;
            const isCorrect = clickedId === question.targetId;
            const distKm = isCorrect ? 0 : Math.round(haversineKm(clickedPt, question.targetCenter));
            const points = calculateQuizScore(distKm, isCorrect);

            submitAttempt({
              questionId: question.id,
              promptTitle: question.promptTitle,
              clickedLngLat: clickedPt,
              clickedFeatureId: clickedId,
              clickedFeatureName: clickedName,
              isCorrect,
              distanceKm: distKm,
              points,
            });
            return;
          }

          if (question.mode === 'kabupaten-drill' && mapInstance.getLayer(LAYER_IDS.KABUPATENS_FILL)) {
            const hits = mapInstance.queryRenderedFeatures(e.point, {
              layers: [LAYER_IDS.KABUPATENS_FILL],
            });
            const hit = hits[0];
            const clickedId = hit?.properties?.id ? String(hit.properties.id) : undefined;
            const clickedName = hit?.properties?.name ? String(hit.properties.name) : undefined;
            const isCorrect = clickedId === question.targetId;
            const distKm = isCorrect ? 0 : Math.round(haversineKm(clickedPt, question.targetCenter));
            const points = calculateQuizScore(distKm, isCorrect);

            submitAttempt({
              questionId: question.id,
              promptTitle: question.promptTitle,
              clickedLngLat: clickedPt,
              clickedFeatureId: clickedId,
              clickedFeatureName: clickedName,
              isCorrect,
              distanceKm: distKm,
              points,
            });
            return;
          }

          if (question.mode === 'meta-guess') {
            const targetClue = dataset.clues.find((c) => c.id === question.clueId);
            const provHits = mapInstance.getLayer(LAYER_IDS.PROVINCES_FILL)
              ? mapInstance.queryRenderedFeatures(e.point, {
                  layers: [LAYER_IDS.PROVINCES_FILL],
                })
              : [];
            const clickedProvId = provHits[0]?.properties?.id
              ? String(provHits[0].properties.id)
              : undefined;
            const clickedProvName = provHits[0]?.properties?.name
              ? String(provHits[0].properties.name)
              : undefined;

            const insideGeom = targetClue
              ? pointInClueGeometry(clickedPt, targetClue.geometry)
              : false;
            const insideProv =
              !!clickedProvId && !!question.targetProvinceIds?.includes(clickedProvId);
            const rawDist = Math.round(haversineKm(clickedPt, question.targetCenter));
            const isCorrect = insideGeom || insideProv || rawDist <= 180;
            const distKm = isCorrect ? Math.min(rawDist, 25) : rawDist;
            const points = calculateQuizScore(distKm, insideGeom || insideProv);

            submitAttempt({
              questionId: question.id,
              promptTitle: question.promptTitle,
              clickedLngLat: clickedPt,
              clickedFeatureId: clickedProvId,
              clickedFeatureName: clickedProvName,
              isCorrect,
              distanceKm: distKm,
              points,
            });
            return;
          }
          return;
        }

        // === SPOT-CHECK PICK MODE ===
        if (state.spotCheckPickMode) {
          const kabHit = mapInstance.getLayer(LAYER_IDS.KABUPATENS_FILL)
            ? mapInstance.queryRenderedFeatures(e.point, { layers: [LAYER_IDS.KABUPATENS_FILL] })[0]
            : undefined;
          const provHit = mapInstance.getLayer(LAYER_IDS.PROVINCES_FILL)
            ? mapInstance.queryRenderedFeatures(e.point, { layers: [LAYER_IDS.PROVINCES_FILL] })[0]
            : undefined;

          setSpotCheckPickMode(false);
          onSpotCheckSelectRef.current?.(clickedPt, {
            provinceId: provHit?.properties?.id ? String(provHit.properties.id) : undefined,
            kabupatenId: kabHit?.properties?.id ? String(kabHit.properties.id) : undefined,
          });
          return;
        }

        // === EXPLORE MODE: WORLD COUNTRY DOT CLICK ===
        if (state.zoom < 5.3 && mapInstance.getLayer(LAYER_IDS.WORLD_DOT)) {
          const worldHits = mapInstance.queryRenderedFeatures(e.point, {
            layers: [LAYER_IDS.WORLD_DOT],
          });
          if (worldHits[0]) {
            const props = worldHits[0].properties || {};
            if (props.status === 'active') {
              requestFlyTo({
                center: dataset.meta.defaultCenter,
                zoom: Math.max(dataset.meta.defaultZoom, 5.4),
              });
            } else {
              showToast(
                `${props.nameDe || props.name}: Coming Soon — Pilotland Indonesien ist bereits voll aktiv!`,
              );
            }
            return;
          }
        }

        // === STREET VIEW COVERAGE CLICK-TO-OPEN ===
        const altPressed = e.originalEvent.altKey;
        if (state.svCoverage && (state.svClickToOpen || altPressed)) {
          const lat = clickedPt[1].toFixed(6);
          const lng = clickedPt[0].toFixed(6);
          const svUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
          window.open(svUrl, '_blank', 'noopener,noreferrer');
          showToast(`Google Street View geöffnet (${lat}, ${lng})`);
          return;
        }

        // === ADMIN POLYGON CLICK ===
        const adminLayers: string[] = [];
        if (state.showKabupatens) adminLayers.push(LAYER_IDS.KABUPATENS_FILL);
        if (state.showProvinces) adminLayers.push(LAYER_IDS.PROVINCES_FILL);
        const existingAdmin = adminLayers.filter((id) => mapInstance?.getLayer(id));
        const hits =
          existingAdmin.length > 0
            ? mapInstance.queryRenderedFeatures(e.point, { layers: existingAdmin })
            : [];

        const top = hits[0];
        if (!top) {
          selectClue(null);
          selectAdmin(null, null);
          return;
        }

        const props = top.properties || {};
        if (top.layer.id === LAYER_IDS.KABUPATENS_FILL) {
          selectClue(null);
          selectAdmin(String(props.id || ''), 2);
          showToast(`${props.adminType || 'Kabupaten'} ${props.name} (${props.provinceName})`);
          return;
        }

        if (top.layer.id === LAYER_IDS.PROVINCES_FILL) {
          selectClue(null);
          selectAdmin(String(props.id || ''), 1);
          showToast(`Provinsi ${props.name} · ${props.islandGroup}`);
        }
      });
    };

    init();

    return () => {
      cancelled = true;
      setStyleLoaded(false);
      setMapInstanceState(null);
      if (mapInstance) {
        mapInstance.remove();
      }
      mapRef.current = null;
    };
  }, [dataset]);

  const refreshTerrainDrape = (map: maplibregl.Map) => {
    const activeTerrain = map.getTerrain();
    if (activeTerrain) {
      map.setTerrain(null);
      map.setTerrain(activeTerrain);
    }
    map.triggerRepaint();
  };

  // 2. Sync Basemap (Standard vs Satellite + Hybrid Labels) + Quiz Anti-Spoiler on Basemap Symbols!
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    const isSat = basemap === 'satellite';
    const hideAllPlaceLabels =
      appMode === 'quiz' &&
      quizPhase === 'playing' &&
      (quizMode === 'province-drill' || quizMode === 'kabupaten-drill');

    if (map.getLayer(LAYER_IDS.SATELLITE)) {
      map.setLayoutProperty(LAYER_IDS.SATELLITE, 'visibility', isSat ? 'visible' : 'none');
    }
    if (map.getLayer(LAYER_IDS.HYBRID_LABELS)) {
      map.setLayoutProperty(
        LAYER_IDS.HYBRID_LABELS,
        'visibility',
        isSat && hybridLabels && !hideAllPlaceLabels ? 'visible' : 'none',
      );
    }

    // Anti-spoiler: Hide OpenFreeMap city/province/place labels during Province & Kabupaten Drill!
    for (const symId of baseSymbolLayerIdsRef.current) {
      if (map.getLayer(symId)) {
        map.setLayoutProperty(symId, 'visibility', hideAllPlaceLabels ? 'none' : 'visible');
      }
    }

    refreshTerrainDrape(map);
  }, [basemap, hybridLabels, appMode, quizPhase, quizMode, styleLoaded]);

  // 3. Sync 3D Terrain & Hillshade
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    if (terrain3D) {
      map.setTerrain({ source: SOURCE_IDS.TERRAIN_DEM, exaggeration: 1.65 });
      if (map.getLayer(LAYER_IDS.HILLSHADE)) {
        map.setLayoutProperty(LAYER_IDS.HILLSHADE, 'visibility', 'visible');
      }
      if (map.getPitch() < 20) {
        map.easeTo({ pitch: 48, duration: 750 });
      }
    } else {
      map.setTerrain(null);
      if (map.getLayer(LAYER_IDS.HILLSHADE)) {
        map.setLayoutProperty(LAYER_IDS.HILLSHADE, 'visibility', 'none');
      }
      if (map.getPitch() > 5) {
        map.easeTo({ pitch: 0, duration: 600 });
      }
    }
    map.triggerRepaint();
  }, [terrain3D, styleLoaded]);

  // 4. Sync Street View Coverage Overlay (Official-Only vs All, opacity, boost, custom URL)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    if (lastSvTileUrlRef.current !== effectiveSvTileUrl) {
      lastSvTileUrlRef.current = effectiveSvTileUrl;
      if (map.getLayer(LAYER_IDS.SV_COVERAGE)) {
        map.removeLayer(LAYER_IDS.SV_COVERAGE);
      }
      if (map.getSource(SOURCE_IDS.SV_COVERAGE)) {
        map.removeSource(SOURCE_IDS.SV_COVERAGE);
      }
      map.addSource(SOURCE_IDS.SV_COVERAGE, {
        type: 'raster',
        tiles: [effectiveSvTileUrl],
        tileSize: 256,
        maxzoom: 18,
      });
      map.addLayer(
        {
          id: LAYER_IDS.SV_COVERAGE,
          type: 'raster',
          source: SOURCE_IDS.SV_COVERAGE,
          layout: { visibility: svCoverage ? 'visible' : 'none' },
          paint: {
            'raster-opacity': svOpacity,
            'raster-contrast': svBoost ? 0.35 : 0.08,
            'raster-saturation': svBoost ? 0.55 : 0.15,
          },
        },
        LAYER_IDS.PROVINCES_FILL,
      );
      refreshTerrainDrape(map);
      return;
    }

    if (map.getLayer(LAYER_IDS.SV_COVERAGE)) {
      map.setLayoutProperty(
        LAYER_IDS.SV_COVERAGE,
        'visibility',
        svCoverage ? 'visible' : 'none',
      );
      map.setPaintProperty(LAYER_IDS.SV_COVERAGE, 'raster-opacity', svOpacity);
      map.setPaintProperty(LAYER_IDS.SV_COVERAGE, 'raster-contrast', svBoost ? 0.35 : 0.08);
      map.setPaintProperty(LAYER_IDS.SV_COVERAGE, 'raster-saturation', svBoost ? 0.55 : 0.15);
      refreshTerrainDrape(map);
    }
  }, [svCoverage, svOpacity, svBoost, effectiveSvTileUrl, styleLoaded]);

  // 5. Sync Administrative Layer Visibility (Explore + Quiz Anti-Spoiler)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    const isQuiz = appMode === 'quiz';
    const hideAdminLabelsForQuiz = isQuiz && quizPhase === 'playing';

    const provVisible = isQuiz
      ? quizMode === 'province-drill' || quizMode === 'meta-guess'
      : showProvinces;

    const kabVisible = isQuiz ? quizMode === 'kabupaten-drill' : showKabupatens;

    const setVis = (id: string, visible: boolean) => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    };

    setVis(LAYER_IDS.PROVINCES_FILL, provVisible);
    setVis(LAYER_IDS.PROVINCES_LINE, provVisible);
    setVis(LAYER_IDS.PROVINCES_LABEL, provVisible && !hideAdminLabelsForQuiz);

    setVis(LAYER_IDS.KABUPATENS_FILL, kabVisible);
    setVis(LAYER_IDS.KABUPATENS_LINE, kabVisible);
    setVis(LAYER_IDS.KABUPATENS_LABEL, kabVisible && !hideAdminLabelsForQuiz);

    refreshTerrainDrape(map);
  }, [appMode, quizPhase, quizMode, showProvinces, showKabupatens, styleLoaded]);

  // 6. On-Demand Exact Real-Boundary Distribution Highlight (ONLY when a Clue is selected or Quiz Feedback!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    let activeClue: Clue | undefined;
    if (appMode === 'explore' && selectedClueId) {
      activeClue = dataset.clues.find((c) => c.id === selectedClueId);
    } else if (appMode === 'quiz' && quizPhase === 'feedback' && quizMode === 'meta-guess') {
      const q = quizQuestions[quizIndex];
      if (q?.clueId) activeClue = dataset.clues.find((c) => c.id === q.clueId);
    }

    const emptyFilter: maplibregl.FilterSpecification = ['in', ['get', 'id'], ['literal', []]];

    if (!activeClue) {
      if (map.getLayer(LAYER_IDS.CLUE_DIST_PROV_FILL)) {
        map.setFilter(LAYER_IDS.CLUE_DIST_PROV_FILL, emptyFilter);
        map.setFilter(LAYER_IDS.CLUE_DIST_PROV_LINE, emptyFilter);
      }
      if (map.getLayer(LAYER_IDS.CLUE_DIST_KAB_FILL)) {
        map.setFilter(LAYER_IDS.CLUE_DIST_KAB_FILL, emptyFilter);
        map.setFilter(LAYER_IDS.CLUE_DIST_KAB_LINE, emptyFilter);
      }
      refreshTerrainDrape(map);
      return;
    }

    const cat = CATEGORY_MAP[activeClue.category];
    const hasKabIds = Boolean(activeClue.kabupatenIds && activeClue.kabupatenIds.length > 0);
    const provIds = activeClue.provinceIds || [];

    // For local clues with exact kabupatenIds -> highlight exact real Kabupaten borders!
    // For regional clues -> highlight exact real Province borders!
    // For national clues -> softly highlight all Indonesian provinces!
    const useKabOnly = activeClue.scope === 'local' && hasKabIds;
    const isNational = activeClue.scope === 'national';

    const provFilter: maplibregl.FilterSpecification = useKabOnly
      ? emptyFilter
      : isNational
        ? ['!=', ['get', 'id'], '']
        : ['in', ['get', 'id'], ['literal', provIds]];

    const kabFilter: maplibregl.FilterSpecification = hasKabIds
      ? ['in', ['get', 'id'], ['literal', activeClue.kabupatenIds!]]
      : emptyFilter;

    if (map.getLayer(LAYER_IDS.CLUE_DIST_PROV_FILL)) {
      map.setFilter(LAYER_IDS.CLUE_DIST_PROV_FILL, provFilter);
      map.setFilter(LAYER_IDS.CLUE_DIST_PROV_LINE, provFilter);
      map.setPaintProperty(LAYER_IDS.CLUE_DIST_PROV_FILL, 'fill-color', cat.fillColor);
      map.setPaintProperty(
        LAYER_IDS.CLUE_DIST_PROV_FILL,
        'fill-opacity',
        isNational ? 0.14 : 0.28,
      );
      map.setPaintProperty(LAYER_IDS.CLUE_DIST_PROV_LINE, 'line-color', cat.color);
    }

    if (map.getLayer(LAYER_IDS.CLUE_DIST_KAB_FILL)) {
      map.setFilter(LAYER_IDS.CLUE_DIST_KAB_FILL, kabFilter);
      map.setFilter(LAYER_IDS.CLUE_DIST_KAB_LINE, kabFilter);
      map.setPaintProperty(LAYER_IDS.CLUE_DIST_KAB_FILL, 'fill-color', cat.fillColor);
      map.setPaintProperty(LAYER_IDS.CLUE_DIST_KAB_LINE, 'line-color', cat.color);
    }

    refreshTerrainDrape(map);
  }, [appMode, selectedClueId, quizPhase, quizMode, quizQuestions, quizIndex, dataset.clues, styleLoaded]);

  // 7. Sync Spot-Check Target Pin on Map
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;
    const src = map.getSource(SOURCE_IDS.SPOT_CHECK) as maplibregl.GeoJSONSource | undefined;
    if (!src) return;

    if (!spotCheckCoords) {
      src.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    src.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: spotCheckCoords },
        },
      ],
    });
  }, [spotCheckCoords, styleLoaded]);

  // 8. Sync Selected Admin Polygon Highlight via GPU feature-state
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    if (selectedAdminRef.current) {
      try {
        map.setFeatureState(
          { source: selectedAdminRef.current.source, id: selectedAdminRef.current.id },
          { selected: false },
        );
      } catch {
        // ignore
      }
      selectedAdminRef.current = null;
    }

    const activeProvId = selectedAdminId || selectedProvinceFilter;
    const activeLevel = selectedAdminId ? selectedAdminLevel : selectedProvinceFilter ? 1 : null;
    if (!activeProvId || !activeLevel) return;

    const list =
      activeLevel === 1 ? dataset.adminIndex.provinces : dataset.adminIndex.kabupatens;
    const match = list.find((item) => item.id === activeProvId);
    if (!match) return;

    const source = activeLevel === 1 ? SOURCE_IDS.PROVINCES : SOURCE_IDS.KABUPATENS;
    try {
      map.setFeatureState({ source, id: match.numericId }, { selected: true });
      selectedAdminRef.current = { source, id: match.numericId };
    } catch {
      // ignore
    }
  }, [selectedAdminId, selectedAdminLevel, selectedProvinceFilter, dataset.adminIndex, styleLoaded]);

  // 9. Sync Quiz Feedback Overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    for (const prev of quizHighlightRef.current) {
      try {
        map.setFeatureState(
          { source: prev.source, id: prev.id },
          { quizCorrect: false, quizWrong: false },
        );
      } catch {
        // ignore
      }
    }
    quizHighlightRef.current = [];

    const feedbackSrc = map.getSource(SOURCE_IDS.QUIZ_FEEDBACK) as
      | maplibregl.GeoJSONSource
      | undefined;

    if (appMode !== 'quiz' || quizPhase !== 'feedback' || !quizLastAttempt) {
      feedbackSrc?.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    const question = quizQuestions[quizIndex];
    if (!question) return;

    const features: GeoJSON.Feature[] = [
      {
        type: 'Feature',
        properties: { kind: 'target' },
        geometry: { type: 'Point', coordinates: question.targetCenter },
      },
      {
        type: 'Feature',
        properties: { kind: 'guess' },
        geometry: { type: 'Point', coordinates: quizLastAttempt.clickedLngLat },
      },
    ];

    if (!quizLastAttempt.isCorrect) {
      features.push({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: [quizLastAttempt.clickedLngLat, question.targetCenter],
        },
      });
    }

    feedbackSrc?.setData({ type: 'FeatureCollection', features });

    const highlightAdmin = (level: 1 | 2, id: string, key: 'quizCorrect' | 'quizWrong') => {
      const list = level === 1 ? dataset.adminIndex.provinces : dataset.adminIndex.kabupatens;
      const item = list.find((x) => x.id === id);
      if (!item) return;
      const source = level === 1 ? SOURCE_IDS.PROVINCES : SOURCE_IDS.KABUPATENS;
      try {
        map.setFeatureState({ source, id: item.numericId }, { [key]: true });
        quizHighlightRef.current.push({ source, id: item.numericId });
      } catch {
        // ignore
      }
    };

    if (question.mode === 'province-drill') {
      highlightAdmin(1, question.targetId, 'quizCorrect');
      if (!quizLastAttempt.isCorrect && quizLastAttempt.clickedFeatureId) {
        highlightAdmin(1, quizLastAttempt.clickedFeatureId, 'quizWrong');
      }
    } else if (question.mode === 'kabupaten-drill') {
      highlightAdmin(2, question.targetId, 'quizCorrect');
      if (!quizLastAttempt.isCorrect && quizLastAttempt.clickedFeatureId) {
        highlightAdmin(2, quizLastAttempt.clickedFeatureId, 'quizWrong');
      }
    } else if (question.mode === 'meta-guess' && question.targetProvinceIds) {
      for (const pid of question.targetProvinceIds) {
        highlightAdmin(1, pid, 'quizCorrect');
      }
    }
  }, [appMode, quizPhase, quizLastAttempt, quizQuestions, quizIndex, dataset.adminIndex, styleLoaded]);

  // 10. FREEZE-FREE imperative flyTo / fitBounds (NEVER passes undefined pitch/bearing keys!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded || !flyToRequest) return;

    if (flyToRequest.bbox) {
      const [minX, minY, maxX, maxY] = flyToRequest.bbox;
      if ([minX, minY, maxX, maxY].every(Number.isFinite)) {
        const container = map.getContainer();
        const padX = Math.min(260, Math.floor(container.clientWidth * 0.22));
        const padY = Math.min(120, Math.floor(container.clientHeight * 0.18));
        map.fitBounds(
          [
            [minX, minY],
            [maxX, maxY],
          ],
          {
            padding: { top: padY, bottom: padY, left: padX, right: padX },
            maxZoom: 11.5,
            duration: flyToRequest.duration ?? 850,
          },
        );
      }
      return;
    }

    const opts: maplibregl.FlyToOptions = {
      duration: flyToRequest.duration ?? 850,
      essential: true,
    };

    if (
      flyToRequest.center &&
      Number.isFinite(flyToRequest.center[0]) &&
      Number.isFinite(flyToRequest.center[1])
    ) {
      opts.center = flyToRequest.center;
    }
    if (typeof flyToRequest.zoom === 'number' && Number.isFinite(flyToRequest.zoom)) {
      opts.zoom = flyToRequest.zoom;
    }
    if (typeof flyToRequest.pitch === 'number' && Number.isFinite(flyToRequest.pitch)) {
      opts.pitch = flyToRequest.pitch;
    }
    if (typeof flyToRequest.bearing === 'number' && Number.isFinite(flyToRequest.bearing)) {
      opts.bearing = flyToRequest.bearing;
    }

    map.flyTo(opts);
  }, [flyToRequest, styleLoaded]);

  return (
    <div
      className={`relative h-full w-full bg-slate-950 ${
        spotCheckPickMode ? 'cursor-crosshair' : ''
      }`}
    >
      <div
        ref={containerRef}
        id="geometa-map-canvas"
        className="h-full w-full"
        aria-label="Interaktive GeoMeta Atlas Weltkarte"
      />

      {/* Freestanding Illustrated SVG Clue Icons Layer */}
      {styleLoaded && mapInstanceState && (
        <ClueMarkersOverlay
          map={mapInstanceState}
          clues={visibleClues}
          selectedClueId={selectedClueId}
          onSelectClue={handleSelectClueFromMarker}
        />
      )}
    </div>
  );
}
