import { ExternalLink, Target } from 'lucide-react';
import { useMapStore } from '../../store/useMapStore';

interface MapContextMenuProps {
  onAnalyzeHere: (coords: [number, number]) => void;
}

export function MapContextMenu({ onAnalyzeHere }: MapContextMenuProps) {
  const menu = useMapStore((s) => s.contextMenu);
  const setContextMenu = useMapStore((s) => s.setContextMenu);

  if (!menu) return null;

  const lat = menu.lngLat[1].toFixed(6);
  const lng = menu.lngLat[0].toFixed(6);
  const svUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;

  return (
    <div
      id="map-context-menu"
      className="glass-panel-strong animate-fade-scale fixed z-50 w-56 overflow-hidden rounded-xl p-1.5 text-xs text-slate-100"
      style={{
        left: Math.min(menu.x, window.innerWidth - 240),
        top: Math.min(menu.y, window.innerHeight - 130),
      }}
    >
      <div className="px-2.5 py-1 font-mono-tech text-[10px] text-slate-400">
        {lat}, {lng}
      </div>

      <button
        type="button"
        onClick={() => {
          setContextMenu(null);
          onAnalyzeHere(menu.lngLat);
        }}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-rose-200 transition hover:bg-rose-500/20 cursor-pointer"
      >
        <Target className="h-3.5 w-3.5 text-rose-400" />
        <span>Spot hier analysieren</span>
      </button>

      <a
        href={svUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => setContextMenu(null)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-sky-200 transition hover:bg-sky-500/20"
      >
        <ExternalLink className="h-3.5 w-3.5 text-sky-400" />
        <span>In Google Street View öffnen</span>
      </a>
    </div>
  );
}
