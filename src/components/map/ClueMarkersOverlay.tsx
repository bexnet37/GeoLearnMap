import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import maplibregl from 'maplibre-gl';
import { CATEGORY_MAP } from '../../data/categories';
import type { Clue } from '../../types/clue';
import { ClueStickerIcon } from '../common/ClueStickerIcon';

interface ClueMarkersOverlayProps {
  map: maplibregl.Map | null;
  clues: Clue[];
  selectedClueId: string | null;
  onSelectClue: (clue: Clue) => void;
}

const IMPORTANCE_WEIGHT: Record<Clue['importance'], number> = {
  'must-know': 3,
  pro: 2,
  niche: 1,
};

/**
 * Renders freestanding illustrated SVG Clue stickers synchronized directly with
 * MapLibre GL's camera via maplibregl.Marker + React portals (60 FPS pan/zoom,
 * CSS scale hover, zero mouse-following hover boxes, screen-space collision avoidance).
 */
export function ClueMarkersOverlay({
  map,
  clues,
  selectedClueId,
  onSelectClue,
}: ClueMarkersOverlayProps) {
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>>(
    new Map(),
  );
  const [visibleIds, setVisibleIds] = useState<Set<string>>(() => new Set());
  const [portalEntries, setPortalEntries] = useState<Array<{ clue: Clue; el: HTMLDivElement }>>([]);

  // Sort by priority so must-know & selected clues always win screen-space collision checks
  const sortedClues = useMemo(() => {
    return [...clues].sort((a, b) => {
      if (a.id === selectedClueId) return -1;
      if (b.id === selectedClueId) return 1;
      return IMPORTANCE_WEIGHT[b.importance] - IMPORTANCE_WEIGHT[a.importance];
    });
  }, [clues, selectedClueId]);

  // 1. Synchronize MapLibre Marker DOM hosts whenever clue list changes
  useEffect(() => {
    if (!map) return;

    const currentMap = markersRef.current;
    const nextIds = new Set(sortedClues.map((c) => c.id));

    // Remove stale markers
    for (const [id, entry] of currentMap.entries()) {
      if (!nextIds.has(id)) {
        entry.marker.remove();
        currentMap.delete(id);
      }
    }

    // Add new markers
    for (const clue of sortedClues) {
      if (!currentMap.has(clue.id)) {
        const el = document.createElement('div');
        el.className = 'geometa-clue-marker-host';
        el.style.pointerEvents = 'none';
        const marker = new maplibregl.Marker({
          element: el,
          anchor: 'bottom',
        })
          .setLngLat(clue.focusPoint)
          .addTo(map);
        currentMap.set(clue.id, { marker, el });
      }
    }

    const entries: Array<{ clue: Clue; el: HTMLDivElement }> = [];
    for (const clue of sortedClues) {
      const item = currentMap.get(clue.id);
      if (item) entries.push({ clue, el: item.el });
    }
    setPortalEntries(entries);
  }, [map, sortedClues]);

  // Cleanup all markers on unmount
  useEffect(() => {
    return () => {
      for (const entry of markersRef.current.values()) {
        entry.marker.remove();
      }
      markersRef.current.clear();
    };
  }, []);

  // 2. Screen-space collision avoidance so icons never pile on top of each other
  useEffect(() => {
    if (!map) return;

    const recomputeCollisions = () => {
      const z = map.getZoom();
      // World overview (< 4.3): keep map completely clean for country markers
      if (z < 4.3 && !selectedClueId) {
        setVisibleIds(new Set());
        return;
      }

      const accepted: Array<{ x: number; y: number }> = [];
      const nextVisible = new Set<string>();
      const minDistSq = z >= 8.5 ? 40 * 40 : z >= 6.5 ? 54 * 54 : 64 * 64;

      for (const clue of sortedClues) {
        const pt = map.project(clue.focusPoint);
        if (clue.id === selectedClueId) {
          accepted.push({ x: pt.x, y: pt.y });
          nextVisible.add(clue.id);
          continue;
        }
        let collides = false;
        for (const other of accepted) {
          const dx = pt.x - other.x;
          const dy = pt.y - other.y;
          if (dx * dx + dy * dy < minDistSq) {
            collides = true;
            break;
          }
        }
        if (!collides) {
          accepted.push({ x: pt.x, y: pt.y });
          nextVisible.add(clue.id);
        }
      }

      setVisibleIds(nextVisible);
    };

    recomputeCollisions();
    map.on('moveend', recomputeCollisions);
    map.on('zoomend', recomputeCollisions);
    map.on('resize', recomputeCollisions);
    return () => {
      map.off('moveend', recomputeCollisions);
      map.off('zoomend', recomputeCollisions);
      map.off('resize', recomputeCollisions);
    };
  }, [map, sortedClues, selectedClueId]);

  // Elevate selected marker z-index above all others
  useEffect(() => {
    for (const [id, entry] of markersRef.current.entries()) {
      entry.el.style.zIndex = id === selectedClueId ? '25' : '10';
    }
  }, [selectedClueId, portalEntries]);

  return (
    <>
      {portalEntries.map(({ clue, el }) => {
        const isShown = visibleIds.has(clue.id);
        const isSelected = clue.id === selectedClueId;
        const cat = CATEGORY_MAP[clue.category];

        return createPortal(
          <button
            type="button"
            data-clue-id={clue.id}
            onClick={(e) => {
              e.stopPropagation();
              onSelectClue(clue);
            }}
            className={`group relative flex flex-col items-center select-none transition-all duration-200 ease-out cursor-pointer focus:outline-none ${
              isShown
                ? 'pointer-events-auto opacity-100 scale-100'
                : 'pointer-events-none opacity-0 scale-75'
            } ${isSelected ? 'scale-115' : 'hover:scale-115'}`}
            aria-label={`${clue.title} (${clue.regionLabel})`}
          >
            {/* Subtle category radial glow on hover / selected */}
            <span
              className={`pointer-events-none absolute -inset-2 rounded-full blur-md transition-opacity duration-200 ${
                isSelected ? 'opacity-65' : 'opacity-0 group-hover:opacity-55'
              }`}
              style={{ backgroundColor: cat.color }}
            />

            {/* Freestanding illustrated SVG sticker */}
            <div className="relative z-10 flex items-center justify-center">
              <ClueStickerIcon
                variant={clue.iconVariant}
                accent={cat.color}
                size={isSelected ? 46 : clue.importance === 'must-know' ? 42 : 36}
              />
            </div>

            {/* Compact label attached directly to the icon (NO mouse-following box) */}
            <span
              className={`relative z-10 -mt-1 max-w-[116px] truncate rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-tight tracking-tight shadow-md backdrop-blur-md transition-colors ${
                isSelected
                  ? 'border-white/50 bg-slate-950/95 text-white'
                  : 'border-white/15 bg-slate-950/82 text-slate-100 group-hover:border-white/40 group-hover:bg-slate-950/95'
              }`}
              style={isSelected ? { boxShadow: `0 0 12px ${cat.color}88` } : undefined}
            >
              {clue.shortLabel}
            </span>
          </button>,
          el,
        );
      })}
    </>
  );
}
