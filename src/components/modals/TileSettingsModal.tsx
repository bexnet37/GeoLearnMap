import { useState } from 'react';
import { RotateCcw, Server, X } from 'lucide-react';
import { DEFAULT_SV_TILE_URL, useMapStore } from '../../store/useMapStore';
import { useUiStore } from '../../store/useUiStore';

export function TileSettingsModal() {
  const open = useUiStore((s) => s.tileSettingsOpen);
  const setOpen = useUiStore((s) => s.setTileSettingsOpen);
  const showToast = useUiStore((s) => s.showToast);

  const svTileUrl = useMapStore((s) => s.svTileUrl);
  const tileHealth = useMapStore((s) => s.tileHealth);
  const setSvTileUrl = useMapStore((s) => s.setSvTileUrl);

  const [draftUrl, setDraftUrl] = useState(svTileUrl);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="glass-panel-strong animate-fade-scale w-full max-w-lg rounded-2xl p-5 text-xs text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-sky-400" />
            <h3 className="font-display text-sm font-bold text-white">
              Street View Coverage Tile-Quelle
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <p className="leading-relaxed text-slate-400">
            Standardmäßig lädt GeoMeta Atlas die offiziellen Google Street View Coverage Tiles direkt.
            Falls dein Browser, AdBlocker oder Firmennetzwerk die Domain blockiert, kannst du hier eine
            alternative URL oder den im Docker-Nginx eingebauten Proxy (
            <code className="font-mono-tech text-sky-300">/tiles/sv/{'{z}/{x}/{y}'}</code>) wählen.
          </p>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">
              Raster-Tile-URL Template
            </label>
            <input
              type="text"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 font-mono-tech text-[11px] text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDraftUrl(DEFAULT_SV_TILE_URL)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Google Direkt-URL
            </button>
            <button
              type="button"
              onClick={() => setDraftUrl('/tiles/sv/{z}/{x}/{y}')}
              className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-[11px] text-sky-200 hover:bg-sky-500/20 cursor-pointer"
            >
              Docker Nginx-Proxy (/tiles/sv/...)
            </button>
          </div>

          {tileHealth.svLastError && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
              Letzter Status: {tileHealth.svLastError}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-xl px-3 py-1.5 text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => {
              setSvTileUrl(draftUrl);
              showToast('Street-View-Tile-Quelle aktualisiert');
              setOpen(false);
            }}
            className="rounded-xl bg-sky-500 px-4 py-1.5 font-semibold text-slate-950 hover:bg-sky-400 cursor-pointer"
          >
            Übernehmen
          </button>
        </div>
      </div>
    </div>
  );
}
