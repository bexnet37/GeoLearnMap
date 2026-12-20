import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { LoadedCountryDataset } from '../data/countries/registry';
import { WORLD_COUNTRIES } from '../data/countries/registry';
import { useMapStore } from '../store/useMapStore';
import { useQuizStore } from '../store/useQuizStore';
import { useUiStore } from '../store/useUiStore';
import { useUserStore } from '../store/useUserStore';
import type { ClueCategory, ClueImportance } from '../types/clue';
import { calculateQuizScore, haversineKm, pointInClueGeometry } from './geoUtils';
import {
  buildClueGeoJsonCollections,
  createUnifiedMapStyle,
  LAYER_IDS,
  SOURCE_IDS,
} from './styleBuilder';

interface MapCanvasProps {
  dataset: LoadedCountryDataset;
  onMapReady?: (map: maplibregl.Map) => void;
}

export function MapCanvas({ dataset, onMapReady }: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [styleLoaded, setStyleLoaded] = useState(false);

  // Track feature-state IDs to clear cleanly without iterating all features
  const hoveredRef = useRef<{ source: string; id: number } | null>(null);
  const selectedAdminRef = useRef<{ source: string; id: number } | null>(null);
  const quizHighlightRef = useRef<Array<{ source: string; id: number }>>([]);
  const lastSvTileUrlRef = useRef<string>('');

  const {
    basemap,
    hybridLabels,
    terrain3D,
    svCoverage,
    svOpacity,
    svBoost,
    svTileUrl,
    showProvinces,
    showKabupatens,
    showMetaPolygons,
    showMetaPins,
    enforceSemanticZoom,
    activeCategories,
    importanceFilter,
    onlyFavorites,
    selectedClueId,
    selectedAdminId,
    selectedAdminLevel,
    zoom,
    flyToRequest,
    setCameraState,
    setHoveredFeature,
    selectClue,
    selectAdmin,
    requestFlyTo,
    setTileHealth,
  } = useMapStore();

  const favoriteClueIds = useUserStore((s) => s.favoriteClueIds);
  const appMode = useUiStore((s) => s.appMode);
  const showToast = useUiStore((s) => s.showToast);

  const quizPhase = useQuizStore((s) => s.phase);
  const quizMode = useQuizStore((s) => s.mode);
  const quizQuestions = useQuizStore((s) => s.questions);
  const quizIndex = useQuizStore((s) => s.currentIndex);
  const quizLastAttempt = useQuizStore((s) => s.lastAttempt);
  const submitAttempt = useQuizStore((s) => s.submitAttempt);

  // Bucket zoom in 0.5 increments so Semantic Zoom filtering only recomputes on step crossings
  const zoomBucket = Math.floor(zoom * 2) / 2;

  const visibleClues = useMemo(() => {
    if (appMode === 'quiz') {
      // During quiz feedback, show ONLY the target clue if in meta-guess mode
      if (quizPhase === 'feedback' && quizMode === 'meta-guess') {
        const currentQ = quizQuestions[quizIndex];
        if (currentQ?.clueId) {
          return dataset.clues.filter((c) => c.id === currentQ.clueId);
        }
      }
      return [];
    }

    return dataset.clues.filter((clue) => {
      if (clue.id === selectedClueId) return true;
      if (!activeCategories.includes(clue.category)) return false;
      if (importanceFilter !== 'all' && clue.importance !== importanceFilter) return false;
      if (onlyFavorites && !favoriteClueIds.includes(clue.id)) return false;
      if (enforceSemanticZoom && zoomBucket < clue.minZoom) return false;
      return true;
    });
  }, [
    appMode,
    quizPhase,
    quizMode,
    quizQuestions,
    quizIndex,
    dataset.clues,
    selectedClueId,
    activeCategories,
    importanceFilter,
    onlyFavorites,
    favoriteClueIds,
    enforceSemanticZoom,
    zoomBucket,
  ]);

  // 1. Initialize MapLibre GL JS instance once
  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;
    let mapInstance: maplibregl.Map | null = null;

    const init = async () => {
      const initialSvUrl = useMapStore.getState().svTileUrl;
      lastSvTileUrlRef.current = initialSvUrl;

      const style = await createUnifiedMapStyle({
        worldCountries: WORLD_COUNTRIES,
        provincesGeoJsonUrl: dataset.provincesGeoJsonUrl,
        kabupatensGeoJsonUrl: dataset.kabupatensGeoJsonUrl,
        adminIndex: dataset.adminIndex,
        svTileUrl: initialSvUrl,
      });

      if (cancelled || !containerRef.current) return;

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
        if (Math.abs(z - prevZ) >= 0.15) {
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

      // High-performance GPU hover tracking
      mapInstance.on('mousemove', (e) => {
        if (!mapInstance) return;
        const state = useMapStore.getState();
        const ui = useUiStore.getState();
        const quiz = useQuizStore.getState();

        const queryLayers: string[] = [];
        if (ui.appMode === 'explore') {
          if (state.zoom < 5.3) queryLayers.push(LAYER_IDS.WORLD_DOT);
          if (state.showMetaPins) queryLayers.push(LAYER_IDS.META_PIN_CIRCLE);
          if (state.showMetaPolygons) queryLayers.push(LAYER_IDS.META_POLY_FILL);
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

        // Clear previous GPU hover feature-state
        if (hoveredRef.current) {
          try {
            mapInstance.setFeatureState(
              { source: hoveredRef.current.source, id: hoveredRef.current.id },
              { hover: false },
            );
          } catch {
            // ignore if source reloaded
          }
          hoveredRef.current = null;
        }

        const top = features[0];
        if (!top) {
          mapInstance.getCanvas().style.cursor =
            ui.appMode === 'quiz' && quiz.phase === 'playing' ? 'crosshair' : '';
          if (state.hoveredFeature) setHoveredFeature(null);
          return;
        }

        mapInstance.getCanvas().style.cursor =
          ui.appMode === 'quiz' && quiz.phase === 'playing' ? 'crosshair' : 'pointer';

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

        // In quiz playing mode, do NOT leak polygon names in hover tooltip!
        if (ui.appMode === 'quiz' && quiz.phase === 'playing') {
          if (state.hoveredFeature) setHoveredFeature(null);
          return;
        }

        const props = top.properties || {};
        const layerId = top.layer.id;

        if (layerId === LAYER_IDS.WORLD_DOT) {
          setHoveredFeature({
            kind: 'country',
            id: String(props.iso2 || ''),
            title: String(props.nameDe || props.name || ''),
            subtitle:
              props.status === 'active'
                ? 'Pilotland aktiv · Klicken zum Hineinfliegen'
                : String(props.teaser || 'Geplant (Coming Soon)'),
            status: props.status === 'active' ? 'active' : 'planned',
            x: e.point.x,
            y: e.point.y,
          });
        } else if (layerId === LAYER_IDS.META_PIN_CIRCLE || layerId === LAYER_IDS.META_POLY_FILL) {
          setHoveredFeature({
            kind: 'clue',
            id: String(props.id || ''),
            title: String(props.title || ''),
            subtitle: String(props.regionLabel || ''),
            category: props.category as ClueCategory,
            importance: props.importance as ClueImportance,
            x: e.point.x,
            y: e.point.y,
          });
        } else if (layerId === LAYER_IDS.KABUPATENS_FILL) {
          setHoveredFeature({
            kind: 'kabupaten',
            id: String(props.id || ''),
            title: String(props.name || ''),
            subtitle: `${props.adminType || 'Kabupaten'} · ${props.provinceName || ''}`,
            x: e.point.x,
            y: e.point.y,
          });
        } else if (layerId === LAYER_IDS.PROVINCES_FILL) {
          setHoveredFeature({
            kind: 'province',
            id: String(props.id || ''),
            title: String(props.name || ''),
            subtitle: `Provinsi · ${props.islandGroup || 'Indonesien'}`,
            x: e.point.x,
            y: e.point.y,
          });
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
        setHoveredFeature(null);
      });

      // Click handler (Explore + Champion Trainer Quiz)
      mapInstance.on('click', (e) => {
        if (!mapInstance) return;
        const ui = useUiStore.getState();
        const quiz = useQuizStore.getState();
        const state = useMapStore.getState();

        // === QUIZ MODE CLICK ===
        if (ui.appMode === 'quiz') {
          if (quiz.phase !== 'playing') return;
          const question = quiz.questions[quiz.currentIndex];
          if (!question) return;

          const clickedPt: [number, number] = [e.lngLat.lng, e.lngLat.lat];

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

        // === EXPLORE MODE CLICK ===
        const queryLayers: string[] = [];
        if (state.zoom < 5.3) queryLayers.push(LAYER_IDS.WORLD_DOT);
        if (state.showMetaPins) queryLayers.push(LAYER_IDS.META_PIN_CIRCLE);
        if (state.showMetaPolygons) queryLayers.push(LAYER_IDS.META_POLY_FILL);
        if (state.showKabupatens) queryLayers.push(LAYER_IDS.KABUPATENS_FILL);
        if (state.showProvinces) queryLayers.push(LAYER_IDS.PROVINCES_FILL);

        const existingLayers = queryLayers.filter((id) => mapInstance?.getLayer(id));
        const hits =
          existingLayers.length > 0
            ? mapInstance.queryRenderedFeatures(e.point, { layers: existingLayers })
            : [];

        const top = hits[0];
        if (!top) {
          selectClue(null);
          selectAdmin(null, null);
          return;
        }

        const props = top.properties || {};
        const layerId = top.layer.id;

        if (layerId === LAYER_IDS.WORLD_DOT) {
          if (props.status === 'active') {
            requestFlyTo({
              center: dataset.meta.defaultCenter,
              zoom: dataset.meta.defaultZoom + 0.4,
            });
          } else {
            showToast(`${props.nameDe || props.name}: Coming Soon — Pilotland Indonesien ist bereits voll aktiv!`);
          }
          return;
        }

        if (layerId === LAYER_IDS.META_PIN_CIRCLE || layerId === LAYER_IDS.META_POLY_FILL) {
          const clueId = String(props.id || '');
          const clue = dataset.clues.find((c) => c.id === clueId);
          if (clue) {
            selectClue(clue.id);
            requestFlyTo({
              center: clue.focusPoint,
              zoom: Math.max(state.zoom, clue.focusZoom || 7.8),
              duration: 950,
            });
          }
          return;
        }

        if (layerId === LAYER_IDS.KABUPATENS_FILL) {
          const id = String(props.id || '');
          selectAdmin(id, 2);
          showToast(`${props.adminType || 'Kabupaten'} ${props.name} (${props.provinceName})`);
          return;
        }

        if (layerId === LAYER_IDS.PROVINCES_FILL) {
          const id = String(props.id || '');
          selectAdmin(id, 1);
          showToast(`Provinsi ${props.name} · ${props.islandGroup}`);
        }
      });
    };

    init();

    return () => {
      cancelled = true;
      setStyleLoaded(false);
      if (mapInstance) {
        mapInstance.remove();
      }
      mapRef.current = null;
    };
  }, [dataset]);

  // Helper to ensure MapLibre v5 3D terrain drape cache updates immediately when layers toggle
  const refreshTerrainDrape = (map: maplibregl.Map) => {
    const activeTerrain = map.getTerrain();
    if (activeTerrain) {
      map.setTerrain(null);
      map.setTerrain(activeTerrain);
    }
    map.triggerRepaint();
  };

  // 2. Sync Basemap (Standard vs Satellite + Hybrid Labels)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    const isSat = basemap === 'satellite';
    if (map.getLayer(LAYER_IDS.SATELLITE)) {
      map.setLayoutProperty(LAYER_IDS.SATELLITE, 'visibility', isSat ? 'visible' : 'none');
    }
    if (map.getLayer(LAYER_IDS.HYBRID_LABELS)) {
      map.setLayoutProperty(
        LAYER_IDS.HYBRID_LABELS,
        'visibility',
        isSat && hybridLabels ? 'visible' : 'none',
      );
    }
    refreshTerrainDrape(map);
  }, [basemap, hybridLabels, styleLoaded]);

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

  // 4. Sync Street View Coverage Overlay (visibility, opacity, boost, custom URL)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    // Hot-swap source if custom tile URL changed
    if (lastSvTileUrlRef.current !== svTileUrl) {
      lastSvTileUrlRef.current = svTileUrl;
      if (map.getLayer(LAYER_IDS.SV_COVERAGE)) {
        map.removeLayer(LAYER_IDS.SV_COVERAGE);
      }
      if (map.getSource(SOURCE_IDS.SV_COVERAGE)) {
        map.removeSource(SOURCE_IDS.SV_COVERAGE);
      }
      map.addSource(SOURCE_IDS.SV_COVERAGE, {
        type: 'raster',
        tiles: [svTileUrl],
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
  }, [svCoverage, svOpacity, svBoost, svTileUrl, styleLoaded]);

  // 5. Sync Administrative & GeoMeta layer visibility (Explore + Quiz overrides)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    const isQuiz = appMode === 'quiz';
    const hideAdminLabelsForQuiz = isQuiz && quizPhase === 'playing';

    const provVisible = isQuiz
      ? quizMode === 'province-drill' || quizMode === 'meta-guess'
      : showProvinces;

    const kabVisible = isQuiz
      ? quizMode === 'kabupaten-drill'
      : showKabupatens;

    const polyVisible = isQuiz
      ? quizPhase === 'feedback' && quizMode === 'meta-guess'
      : showMetaPolygons;

    const pinVisible = isQuiz
      ? quizPhase === 'feedback' && quizMode === 'meta-guess'
      : showMetaPins;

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

    setVis(LAYER_IDS.META_POLY_FILL, polyVisible);
    setVis(LAYER_IDS.META_POLY_LINE, polyVisible);

    setVis(LAYER_IDS.META_PIN_HALO, pinVisible);
    setVis(LAYER_IDS.META_PIN_CIRCLE, pinVisible);
    setVis(LAYER_IDS.META_PIN_LABEL, pinVisible);

    refreshTerrainDrape(map);
  }, [
    appMode,
    quizPhase,
    quizMode,
    showProvinces,
    showKabupatens,
    showMetaPolygons,
    showMetaPins,
    styleLoaded,
  ]);

  // 6. Sync GeoMeta Polygons & Pins GeoJSON data (category, importance & Semantic Zoom)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    const { polygons, pins } = buildClueGeoJsonCollections(visibleClues, selectedClueId);
    const polySrc = map.getSource(SOURCE_IDS.META_POLYGONS) as maplibregl.GeoJSONSource | undefined;
    const pinSrc = map.getSource(SOURCE_IDS.META_PINS) as maplibregl.GeoJSONSource | undefined;
    polySrc?.setData(polygons);
    pinSrc?.setData(pins);
  }, [visibleClues, selectedClueId, styleLoaded]);

  // 7. Sync Selected Admin Polygon Highlight via GPU feature-state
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

    if (!selectedAdminId || !selectedAdminLevel) return;

    const list =
      selectedAdminLevel === 1
        ? dataset.adminIndex.provinces
        : dataset.adminIndex.kabupatens;
    const match = list.find((item) => item.id === selectedAdminId);
    if (!match) return;

    const source =
      selectedAdminLevel === 1 ? SOURCE_IDS.PROVINCES : SOURCE_IDS.KABUPATENS;
    try {
      map.setFeatureState({ source, id: match.numericId }, { selected: true });
      selectedAdminRef.current = { source, id: match.numericId };
    } catch {
      // ignore
    }
  }, [selectedAdminId, selectedAdminLevel, dataset.adminIndex, styleLoaded]);

  // 8. Sync Quiz Feedback Overlay (Guess Pin, Target Pin, Line & Polygon Coloring)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    // Clear previous quiz polygon states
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

    // Color target & wrong admin polygons via feature-state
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

  // 9. Execute imperative flyTo / fitBounds requests
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded || !flyToRequest) return;

    if (flyToRequest.bbox) {
      const [minX, minY, maxX, maxY] = flyToRequest.bbox;
      map.fitBounds(
        [
          [minX, minY],
          [maxX, maxY],
        ],
        {
          padding: { top: 140, bottom: 110, left: 360, right: 380 },
          maxZoom: 11.5,
          duration: flyToRequest.duration ?? 950,
        },
      );
      return;
    }

    map.flyTo({
      center: flyToRequest.center,
      zoom: flyToRequest.zoom,
      pitch: flyToRequest.pitch,
      bearing: flyToRequest.bearing,
      duration: flyToRequest.duration ?? 950,
      essential: true,
    });
  }, [flyToRequest, styleLoaded]);

  return (
    <div
      ref={containerRef}
      id="geometa-map-canvas"
      className="h-full w-full bg-slate-950"
      aria-label="Interaktive GeoMeta Atlas Weltkarte"
    />
  );
}
