import { useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Eye,
  Globe,
  Layers,
  Map as MapIcon,
  Mountain,
  MousePointerClick,
  Satellite,
  Settings2,
  SlidersHorizontal,
} from 'lucide-react';
import { useMapStore } from '../../store/useMapStore';
import { useUiStore } from '../../store/useUiStore';

interface BasemapSwitcherProps {
  onTogglePitch3D: () => void;
}

export function BasemapSwitcher({ onTogglePitch3D }: BasemapSwitcherProps) {
  const [svControlsOpen, setSvControlsOpen] = useState(false);

  const {
    basemap,
    hybridLabels,
    terrain3D,
    pitch,
    svCoverage,
    svCoverageMode,
    svClickToOpen,
    svOpacity,
    svBoost,
    tileHealth,
    setBasemap,
    toggleHybridLabels,
    toggleTerrain3D,
    toggleSvCoverage,
    setSvCoverageMode,
    toggleSvClickToOpen,
    setSvOpacity,
    toggleSvBoost,
  } = useMapStore();

  const setTileSettingsOpen = useUiStore((s) => s.setTileSettingsOpen);
  const isPitched3D = pitch > 18;

  return (
    <div className="pointer-events-auto flex flex-col gap-2">
      {/* Subtle Active Street View Click-to-Open Hint / Quick-Toggle */}
      {svCoverage && !svControlsOpen && (
        <div className="glass-panel animate-fade-scale flex flex-wrap items-center gap-2 rounded-xl px-2.5 py-1.5 text-[11px] text-slate-200">
          <div className="flex rounded-lg border border-white/10 bg-slate-900/80 p-0.5">
            <button
              id="btn-sv-mode-official"
              type="button"
              onClick={() => setSvCoverageMode('official')}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                svCoverageMode === 'official'
                  ? 'bg-sky-500/25 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Nur offizielle Google Street View Straßen (ohne Photospheres)"
            >
              Nur Official
            </button>
            <button
              id="btn-sv-mode-all"
              type="button"
              onClick={() => setSvCoverageMode('all')}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                svCoverageMode === 'all'
                  ? 'bg-sky-500/25 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Offizielle Coverage + inoffizielle Photospheres / Ari"
            >
              + Photospheres
            </button>
          </div>

          <button
            id="btn-sv-click-toggle"
            type="button"
            onClick={toggleSvClickToOpen}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-medium transition cursor-pointer ${
              svClickToOpen
                ? 'border-sky-400/45 bg-sky-500/20 text-sky-200'
                : 'border-white/10 bg-slate-900/60 text-slate-400 hover:text-slate-200'
            }`}
            title="Bei aktivem Street-View-Overlay öffnet ein Klick auf eine Straße direkt Google Street View (oder jederzeit per Alt+Klick)"
          >
            <MousePointerClick className="h-3 w-3" />
            <span>{svClickToOpen ? 'Klick → SV öffnen: AN' : 'Klick → SV: Alt+Klick'}</span>
          </button>
        </div>
      )}

      {/* Expandable Street View Options Popover */}
      {svCoverage && svControlsOpen && (
        <div className="glass-panel-strong animate-fade-scale w-72 rounded-xl p-3 text-xs text-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sky-300">Street View Coverage</span>
            <button
              type="button"
              onClick={() => setTileSettingsOpen(true)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Benutzerdefinierte Tile-URL / Nginx-Proxy konfigurieren"
            >
              <Settings2 className="h-3 w-3" />
              Tile-URL
            </button>
          </div>

          {/* Official vs All Filter */}
          <div>
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Coverage-Filter
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-slate-900/80 p-0.5">
              <button
                type="button"
                onClick={() => setSvCoverageMode('official')}
                className={`rounded-md py-1 text-[11px] font-semibold transition cursor-pointer ${
                  svCoverageMode === 'official'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Nur Official
              </button>
              <button
                type="button"
                onClick={() => setSvCoverageMode('all')}
                className={`rounded-md py-1 text-[11px] font-semibold transition cursor-pointer ${
                  svCoverageMode === 'all'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                + Unofficial
              </button>
            </div>
            <p className="mt-1 text-[10px] leading-snug text-slate-400">
              {svCoverageMode === 'official'
                ? 'Filtert Photospheres & Ari heraus (cc=1e2) — exakt GeoGuessr-relevant.'
                : 'Zeigt zusätzlich Photospheres (1e3) & inoffizielle Coverage (1e10).'}
            </p>
          </div>

          {/* Click-to-open SV toggle */}
          <button
            type="button"
            onClick={toggleSvClickToOpen}
            className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
              svClickToOpen
                ? 'border-sky-400/45 bg-sky-500/20 text-sky-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <ExternalLink className="h-3 w-3" />
              Klick auf Straße → Street View
            </span>
            <span className="font-mono-tech">{svClickToOpen ? 'AN' : 'ALT'}</span>
          </button>

          <label className="block">
            <div className="mb-1 flex justify-between text-[11px] text-slate-400">
              <span>Deckkraft</span>
              <span className="font-mono-tech text-slate-200">
                {Math.round(svOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={svOpacity}
              onChange={(e) => setSvOpacity(parseFloat(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={toggleSvBoost}
            className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
              svBoost
                ? 'border-sky-400/40 bg-sky-500/20 text-sky-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <span>Kontrast-Highlight (Satellit)</span>
            <span className="font-mono-tech">{svBoost ? 'AN' : 'AUS'}</span>
          </button>

          {tileHealth.svCoverage === 'error' && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 p-2 text-[11px] text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div>
                Tile-Abruf blockiert. Klicke auf <b>Tile-URL</b> für Proxy/Fallback.
              </div>
            </div>
          )}
        </div>
      )}

      {/* Primary Control Dock */}
      <div className="glass-panel flex flex-col gap-2 rounded-2xl p-2">
        {/* Row 1: Basemap Toggle */}
        <div className="flex items-center gap-1.5">
          <div className="flex rounded-xl border border-white/10 bg-slate-900/80 p-0.5">
            <button
              id="btn-basemap-standard"
              type="button"
              onClick={() => setBasemap('standard')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                basemap === 'standard'
                  ? 'bg-emerald-500/20 text-emerald-200 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Standard-Straßenkarte (M)"
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Standard</span>
            </button>
            <button
              id="btn-basemap-satellite"
              type="button"
              onClick={() => setBasemap('satellite')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                basemap === 'satellite'
                  ? 'bg-emerald-500/20 text-emerald-200 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Satellitenansicht Esri World Imagery (M)"
            >
              <Satellite className="h-3.5 w-3.5" />
              <span>Satellit</span>
            </button>
          </div>

          {basemap === 'satellite' && (
            <button
              id="btn-hybrid-labels"
              type="button"
              onClick={toggleHybridLabels}
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                hybridLabels
                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/10 bg-slate-900/60 text-slate-400 hover:text-slate-200'
              }`}
              title="Ortsnamen & Grenzen über Satellitenbild"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Labels</span>
            </button>
          )}
        </div>

        {/* Row 2: Street View Coverage + 3D Terrain & Pitch */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-xl border border-white/10 bg-slate-900/75 p-0.5">
            <button
              id="btn-sv-coverage"
              type="button"
              onClick={toggleSvCoverage}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                svCoverage
                  ? 'bg-sky-500 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.4)]'
                  : 'text-sky-300 hover:bg-sky-500/15'
              }`}
              title="Google Street View Coverage ein-/ausblenden (Hotkey: S)"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Street View</span>
              <kbd
                className={`rounded px-1 py-0.5 font-mono-tech text-[10px] ${
                  svCoverage ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                S
              </kbd>
            </button>

            {svCoverage && (
              <button
                type="button"
                onClick={() => setSvControlsOpen((v) => !v)}
                className={`ml-0.5 flex h-7 w-7 items-center justify-center rounded-lg transition cursor-pointer ${
                  svControlsOpen
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
                title="Deckkraft, Official-Filter & Tile-Optionen"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            id="btn-terrain-3d"
            type="button"
            onClick={toggleTerrain3D}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              terrain3D
                ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                : 'border-white/10 bg-slate-900/75 text-slate-300 hover:bg-white/10'
            }`}
            title="3D-Gelände & Hillshade-Relief zuschalten (Hotkey: T)"
          >
            <Mountain className="h-3.5 w-3.5" />
            <span>3D-Terrain</span>
          </button>

          <button
            id="btn-pitch-toggle"
            type="button"
            onClick={onTogglePitch3D}
            className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 font-mono-tech text-xs font-semibold transition cursor-pointer ${
              isPitched3D
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                : 'border-white/10 bg-slate-900/75 text-slate-400 hover:text-white'
            }`}
            title="Kameraneigung 2D ↔ 3D umschalten"
          >
            <Globe className="h-3 w-3" />
            <span>{isPitched3D ? '3D' : '2D'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
