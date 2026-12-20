import { useState } from 'react';
import {
  Car,
  ChevronRight,
  Crosshair,
  ExternalLink,
  Globe2,
  MapPin,
  Shield,
  Target,
  X,
} from 'lucide-react';
import type { LoadedCountryDataset } from '../../data/countries/registry';
import { parseLatLngInput, type SpotCheckResult } from '../../map/spotCheck';
import { useMapStore } from '../../store/useMapStore';
import { useUiStore } from '../../store/useUiStore';
import type { Clue } from '../../types/clue';
import { CategoryBadge } from '../common/CategoryBadge';
import { ClueStickerIcon } from '../common/ClueStickerIcon';
import { CATEGORY_MAP } from '../../data/categories';

interface SpotCheckDrawerProps {
  dataset: LoadedCountryDataset;
  result: SpotCheckResult | null;
  loading: boolean;
  onAnalyzeCoords: (coords: [number, number]) => void;
}

function ClueRow({ clue, onSelect }: { clue: Clue; onSelect: (c: Clue) => void }) {
  const cat = CATEGORY_MAP[clue.category];
  return (
    <button
      type="button"
      onClick={() => onSelect(clue)}
      className="flex w-full items-center gap-2.5 rounded-xl border border-white/8 bg-slate-900/60 p-2 text-left transition hover:border-emerald-400/40 hover:bg-slate-900 cursor-pointer"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950/70">
        <ClueStickerIcon variant={clue.iconVariant} accent={cat.color} size={30} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-white">{clue.title}</div>
        <div className="mt-0.5 flex items-center gap-1.5">
          <CategoryBadge category={clue.category} compact />
          <span className="truncate text-[10px] text-slate-400">{clue.regionLabel}</span>
        </div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
    </button>
  );
}

export function SpotCheckDrawer({
  dataset,
  result,
  loading,
  onAnalyzeCoords,
}: SpotCheckDrawerProps) {
  const spotCheckOpen = useUiStore((s) => s.spotCheckOpen);
  const setSpotCheckOpen = useUiStore((s) => s.setSpotCheckOpen);
  const showToast = useUiStore((s) => s.showToast);

  const {
    spotCheckPickMode,
    setSpotCheckPickMode,
    setSpotCheckCoords,
    selectClue,
    requestFlyTo,
  } = useMapStore();

  const [coordInput, setCoordInput] = useState('');

  if (!spotCheckOpen) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseLatLngInput(coordInput);
    if (!parsed) {
      showToast('Bitte gültige Koordinaten eingeben, z. B. -9.6836, 120.1458');
      return;
    }
    onAnalyzeCoords(parsed);
    requestFlyTo({ center: parsed, zoom: 8.5, duration: 850 });
  };

  const handleOpenClue = (clue: Clue) => {
    selectClue(clue.id);
    requestFlyTo({
      center: clue.focusPoint,
      zoom: Math.max(7.2, clue.focusZoom || 7.5),
      duration: 850,
    });
  };

  const svUrl = result
    ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${result.coords[1].toFixed(
        6,
      )},${result.coords[0].toFixed(6)}`
    : null;

  return (
    <aside
      id="spot-check-drawer"
      className="glass-panel-strong animate-slide-left pointer-events-auto fixed bottom-28 left-3 top-16 z-30 flex w-[calc(100vw-1.5rem)] max-w-[368px] flex-col overflow-hidden rounded-2xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-white/10 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-400/35 bg-rose-500/20 text-rose-300">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Post-Game Spot-Check
            </h2>
            <p className="text-[11px] text-slate-400">
              Welche Clues hätte ich hier haben können?
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setSpotCheckOpen(false);
            setSpotCheckPickMode(false);
            setSpotCheckCoords(null);
          }}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Spot-Check schließen"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Controls: Pick on Map or Paste Lat, Lng */}
      <div className="space-y-2.5 border-b border-white/10 bg-slate-950/40 p-3.5 text-xs">
        <button
          id="btn-spot-pick-map"
          type="button"
          onClick={() => setSpotCheckPickMode(!spotCheckPickMode)}
          className={`flex w-full items-center justify-center gap-2 rounded-xl border py-2 text-xs font-semibold transition cursor-pointer ${
            spotCheckPickMode
              ? 'border-rose-400 bg-rose-500 text-slate-950 shadow-lg shadow-rose-500/25'
              : 'border-rose-400/35 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span>
            {spotCheckPickMode
              ? 'Jetzt auf beliebigen Punkt auf der Karte klicken...'
              : 'Punkt auf Karte setzen (oder Rechtsklick)'}
          </span>
        </button>

        <form onSubmit={handleManualSubmit} className="flex gap-1.5">
          <input
            id="input-spot-coords"
            type="text"
            value={coordInput}
            onChange={(e) => setCoordInput(e.target.value)}
            placeholder="Lat, Lng einfügen (z. B. -9.68, 120.15)"
            className="min-w-0 flex-1 rounded-xl border border-white/12 bg-slate-900/80 px-3 py-1.5 font-mono-tech text-[11px] text-white placeholder-slate-500 focus:border-rose-400/50 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/15 cursor-pointer"
          >
            Prüfen
          </button>
        </form>
      </div>

      {/* Analysis Result Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-10 text-slate-300">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-rose-400 border-t-transparent" />
            <span>Analysiere Provinz, Kabupaten & Metas...</span>
          </div>
        )}

        {!loading && !result && (
          <div className="rounded-xl border border-white/8 bg-slate-900/50 p-4 text-center text-slate-400 leading-relaxed">
            Klicke oben auf <b className="text-slate-200">Punkt auf Karte setzen</b>, füge Koordinaten
            aus deiner letzten GeoGuessr-Runde ein oder mache einen{' '}
            <b className="text-slate-200">Rechtsklick</b> irgendwo auf der Karte.
          </div>
        )}

        {!loading && result && (
          <>
            {/* Resolved Admin Hierarchy Card */}
            <div className="rounded-xl border border-white/12 bg-slate-900/75 p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono-tech text-slate-400">
                <span>
                  {result.coords[1].toFixed(5)}, {result.coords[0].toFixed(5)}
                </span>
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-rose-200">
                  {result.inCountry ? dataset.meta.nameDe : 'Außerhalb Indonesien'}
                </span>
              </div>

              {result.inCountry ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-200">
                    <Shield className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                    <span className="text-slate-400">Provinz:</span>
                    <span className="font-semibold text-white">
                      {result.province?.name || 'Unbekannt'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-200">
                    <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span className="text-slate-400">Kabupaten:</span>
                    <span className="font-semibold text-white">
                      {result.kabupaten
                        ? `${result.kabupaten.adminType} ${result.kabupaten.name}`
                        : 'Küste / Wasser'}
                    </span>
                  </div>
                  {result.licensePlates.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Car className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                      <span className="text-slate-400">Kennzeichen:</span>
                      {result.licensePlates.map((lp) => (
                        <span
                          key={lp.code}
                          title={lp.region}
                          className="rounded border border-white/25 bg-slate-950 px-1.5 py-0.5 font-mono-tech text-[11px] font-bold text-white"
                        >
                          {lp.code}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-slate-400">
                  Dieser Punkt liegt außerhalb der Grenzen des aktuellen Pilotlands (Indonesien).
                </p>
              )}

              {svUrl && (
                <a
                  href={svUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-[11px] font-bold text-slate-950 transition hover:bg-sky-400"
                >
                  <span>Genau diesen Punkt in Google Street View öffnen</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {result.inCountry && (
              <>
                {/* 1. Lokal / Kabupaten-spezifisch */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    <span>1. Lokal / Kabupaten-spezifisch</span>
                    <span className="font-mono-tech">{result.localClues.length}</span>
                  </div>
                  {result.localClues.length > 0 ? (
                    <div className="space-y-1.5">
                      {result.localClues.map((c) => (
                        <ClueRow key={c.id} clue={c} onSelect={handleOpenClue} />
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-white/5 bg-slate-900/40 px-3 py-2 text-[11px] text-slate-500">
                      Keine exklusiven Kabupaten-Sonderclues für diesen Punkt hinterlegt.
                    </p>
                  )}
                </div>

                {/* 2. Provinz- & Insel-Clues */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    <span>2. Provinz- & Insel-Clues</span>
                    <span className="font-mono-tech">{result.regionalClues.length}</span>
                  </div>
                  {result.regionalClues.length > 0 ? (
                    <div className="space-y-1.5">
                      {result.regionalClues.map((c) => (
                        <ClueRow key={c.id} clue={c} onSelect={handleOpenClue} />
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-white/5 bg-slate-900/40 px-3 py-2 text-[11px] text-slate-500">
                      Keine spezifischen Provinz-Clues für diese Region.
                    </p>
                  )}
                </div>

                {/* 3. Landesweite / Allgemeine Clues */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                    <span className="inline-flex items-center gap-1">
                      <Globe2 className="h-3 w-3" />
                      3. Landesweite / Allgemeine Clues
                    </span>
                    <span className="font-mono-tech">{result.nationalClues.length}</span>
                  </div>
                  <div className="space-y-1.5">
                    {result.nationalClues.map((c) => (
                      <ClueRow key={c.id} clue={c} onSelect={handleOpenClue} />
                    ))}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
