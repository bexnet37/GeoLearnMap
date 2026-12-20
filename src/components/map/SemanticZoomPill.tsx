import { Compass, Globe2 } from 'lucide-react';
import { useMapStore } from '../../store/useMapStore';
import type { SemanticZoomTier } from '../../types/map';

const TIER_INFO: Record<SemanticZoomTier, { label: string; desc: string; dot: string }> = {
  world: {
    label: 'Welt-Ebene',
    desc: 'GeoGuessr-Länder',
    dot: 'bg-slate-400',
  },
  country: {
    label: 'Landes-Ebene',
    desc: 'Provinzen & Haupt-Metas',
    dot: 'bg-emerald-400',
  },
  region: {
    label: 'Regions-Ebene',
    desc: 'Polygone & Kabupatens',
    dot: 'bg-cyan-400',
  },
  local: {
    label: 'Lokal-Ebene',
    desc: 'Spots, Bollards & Schilder',
    dot: 'bg-amber-400',
  },
};

interface SemanticZoomPillProps {
  visibleClueCount: number;
  totalClueCount: number;
  onFlyWorld: () => void;
  onFlyIndonesia: () => void;
}

export function SemanticZoomPill({
  visibleClueCount,
  totalClueCount,
  onFlyWorld,
  onFlyIndonesia,
}: SemanticZoomPillProps) {
  const zoom = useMapStore((s) => s.zoom);
  const tier = useMapStore((s) => s.semanticTier);
  const info = TIER_INFO[tier];

  return (
    <div className="glass-panel pointer-events-auto flex items-center gap-2.5 rounded-full px-3.5 py-1.5 text-xs">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${info.dot}`} />
        <span className="font-mono-tech font-semibold text-slate-100">
          Z {zoom.toFixed(1)}
        </span>
        <span className="text-slate-500">·</span>
        <span className="font-medium text-slate-200">{info.label}</span>
        <span className="hidden text-slate-400 sm:inline">({info.desc})</span>
      </div>

      <span className="hidden h-3.5 w-px bg-white/15 md:block" />

      <span className="hidden font-mono-tech text-[11px] text-emerald-300 md:inline">
        {visibleClueCount}/{totalClueCount} Metas
      </span>

      <span className="h-3.5 w-px bg-white/15" />

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onFlyWorld}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
          title="Auf Weltansicht herauszoomen"
        >
          <Globe2 className="h-3 w-3" />
          <span className="hidden sm:inline">Welt</span>
        </button>
        <button
          type="button"
          onClick={onFlyIndonesia}
          className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200 transition hover:bg-emerald-500/25 cursor-pointer"
          title="Auf Indonesien zentrieren"
        >
          <Compass className="h-3 w-3" />
          <span>ID</span>
        </button>
      </div>
    </div>
  );
}
