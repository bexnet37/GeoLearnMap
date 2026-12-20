import {
  ChevronDown,
  Compass,
  GitCompareArrows,
  Map as MapIcon,
  Search,
  Target,
  Trophy,
} from 'lucide-react';
import type { CountryMeta } from '../../types/country';
import { useMapStore } from '../../store/useMapStore';
import { useQuizStore } from '../../store/useQuizStore';
import { useUiStore } from '../../store/useUiStore';

interface TopHeaderProps {
  meta: CountryMeta;
  clueCount: number;
  provinceCount: number;
  kabupatenCount: number;
}

export function TopHeader({
  meta,
  clueCount,
  provinceCount,
  kabupatenCount,
}: TopHeaderProps) {
  const {
    appMode,
    countryDrawerOpen,
    spotCheckOpen,
    compareSlots,
    setAppMode,
    setCountryDrawerOpen,
    setSpotCheckOpen,
    setSearchModalOpen,
    setCompareModalOpen,
  } = useUiStore();

  const setSpotCheckPickMode = useMapStore((s) => s.setSpotCheckPickMode);
  const resetToSetup = useQuizStore((s) => s.resetToSetup);
  const filledCompareSlots = compareSlots.filter(Boolean).length;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3">
      {/* Left Cluster: Brand + Country Info Trigger */}
      <div className="pointer-events-auto flex items-center gap-2 shrink-0">
        <div className="glass-panel flex items-center gap-2.5 whitespace-nowrap rounded-2xl px-3.5 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/20 text-emerald-300">
            <Compass className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <h1 className="font-display text-sm font-bold tracking-tight text-white">
              GeoMeta Atlas
            </h1>
            <p className="hidden text-[10px] text-slate-400 sm:block">
              Alpha 1.1 · Semantic Atlas
            </p>
          </div>
        </div>

        <button
          id="btn-country-drawer"
          type="button"
          onClick={() => {
            const next = !countryDrawerOpen;
            setCountryDrawerOpen(next);
            if (next) {
              setSpotCheckOpen(false);
              setSpotCheckPickMode(false);
            }
          }}
          className={`glass-panel flex items-center gap-2 whitespace-nowrap rounded-2xl px-3 py-2 text-xs transition cursor-pointer ${
            countryDrawerOpen
              ? 'border-emerald-400/50 bg-emerald-950/70 text-emerald-100'
              : 'text-slate-100 hover:border-white/25 hover:bg-slate-900/90'
          }`}
          title="Länder-Stammdaten, Kennzeichen, Provinzen & Kabupatens öffnen"
        >
          <span className="inline-flex h-5 w-7 items-center justify-center rounded bg-rose-600/90 text-[10px] font-bold text-white shadow-sm">
            {meta.iso2.toUpperCase()}
          </span>
          <div className="text-left leading-tight">
            <div className="font-semibold text-white">{meta.nameDe}</div>
            <div className="hidden text-[10px] text-slate-400 md:block">
              {provinceCount} Prov. · {kabupatenCount} Kab. · {clueCount} Metas
            </div>
          </div>
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
              countryDrawerOpen ? 'rotate-180 text-emerald-300' : ''
            }`}
          />
        </button>
      </div>

      {/* Center Cluster: Global Quick Search */}
      <div className="pointer-events-auto hidden flex-1 justify-center xl:flex">
        <button
          id="btn-global-search"
          type="button"
          onClick={() => setSearchModalOpen(true)}
          className="glass-panel flex w-full max-w-md items-center justify-between gap-3 rounded-2xl px-3.5 py-2 text-xs text-slate-400 transition hover:border-white/25 hover:text-slate-200 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <span>Suche Clues, Provinzen, Kabupatens oder Kennzeichen (DK, Sumba)...</span>
          </span>
          <kbd className="rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono-tech text-[10px] text-slate-300">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right Cluster: Search (compact) + Mode Switcher + Spot-Check + Compare */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSearchModalOpen(true)}
          className="glass-panel flex h-9 w-9 items-center justify-center rounded-xl text-slate-300 hover:text-white xl:hidden cursor-pointer"
          aria-label="Suche öffnen"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Explore vs Champion-Trainer Mode Switcher */}
        <div className="glass-panel flex items-center rounded-2xl p-1">
          <button
            id="btn-mode-explore"
            type="button"
            onClick={() => setAppMode('explore')}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              appMode === 'explore'
                ? 'bg-emerald-500/20 text-emerald-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>Atlas</span>
          </button>
          <button
            id="btn-mode-quiz"
            type="button"
            onClick={() => {
              setAppMode('quiz');
              setCountryDrawerOpen(false);
              setSpotCheckOpen(false);
              setSpotCheckPickMode(false);
              resetToSetup();
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              appMode === 'quiz'
                ? 'bg-amber-500/20 text-amber-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Trainer</span>
          </button>
        </div>

        {/* Post-Game Spot-Check Button */}
        <button
          id="btn-spot-check"
          type="button"
          onClick={() => {
            setAppMode('explore');
            const next = !spotCheckOpen;
            setSpotCheckOpen(next);
            if (next) {
              setCountryDrawerOpen(false);
              setSpotCheckPickMode(true);
            } else {
              setSpotCheckPickMode(false);
            }
          }}
          className={`glass-panel flex items-center gap-1.5 whitespace-nowrap rounded-2xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
            spotCheckOpen
              ? 'border-rose-400/50 bg-rose-950/75 text-rose-100'
              : 'text-slate-200 hover:border-rose-400/40 hover:text-white'
          }`}
          title="Post-Game Spot-Check: Analysiere eine beliebige Location (oder Rechtsklick auf Karte)"
        >
          <Target className="h-3.5 w-3.5 text-rose-400" />
          <span className="hidden sm:inline">Spot-Check</span>
        </button>

        {/* Compare View Button */}
        <button
          id="btn-compare-modal"
          type="button"
          onClick={() => setCompareModalOpen(true)}
          className="glass-panel flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white cursor-pointer"
          title="Vergleichs-Modus öffnen (2 Clues/Regionen nebeneinander)"
        >
          <GitCompareArrows className="h-3.5 w-3.5 text-cyan-300" />
          <span className="hidden md:inline">Vergleich</span>
          <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.5 font-mono-tech text-[10px] text-cyan-200">
            {filledCompareSlots}/2
          </span>
        </button>
      </div>
    </header>
  );
}
