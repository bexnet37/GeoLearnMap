import {
  ChevronUp,
  Filter,
  Hexagon,
  MapPin,
  Sparkles,
  Star,
} from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import type { Clue, ClueImportance } from '../../types/clue';
import { useMapStore } from '../../store/useMapStore';
import { useUiStore } from '../../store/useUiStore';
import { useUserStore } from '../../store/useUserStore';
import { CategoryIcon } from '../common/CategoryBadge';

interface FilterDockProps {
  clues: Clue[];
}

export function FilterDock({ clues }: FilterDockProps) {
  const {
    activeCategories,
    importanceFilter,
    onlyFavorites,
    showProvinces,
    showKabupatens,
    showMetaPolygons,
    showMetaPins,
    enforceSemanticZoom,
    toggleCategory,
    setAllCategories,
    setImportanceFilter,
    toggleOnlyFavorites,
    toggleProvinces,
    toggleKabupatens,
    toggleMetaPolygons,
    toggleMetaPins,
    toggleSemanticZoom,
  } = useMapStore();

  const favoriteCount = useUserStore((s) => s.favoriteClueIds.length);
  const { filterDockCollapsed, toggleFilterDock } = useUiStore();

  const countByCat = CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = clues.filter((c) => c.category === cat.id).length;
      return acc;
    },
    {} as Record<string, number>,
  );

  if (filterDockCollapsed) {
    return (
      <div className="pointer-events-auto">
        <button
          type="button"
          onClick={toggleFilterDock}
          className="glass-panel flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
        >
          <Filter className="h-3.5 w-3.5 text-emerald-400" />
          <span>Filter & Layer ({activeCategories.length}/8)</span>
        </button>
      </div>
    );
  }

  return (
    <div className="glass-panel pointer-events-auto max-w-[calc(100vw-1.5rem)] rounded-2xl p-2.5 text-xs">
      {/* Row 1: Category Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => {
          const active = activeCategories.includes(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => toggleCategory(cat.id)}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                active
                  ? `${cat.bgClass} ${cat.textClass} border-white/15`
                  : 'border-white/5 bg-slate-900/50 text-slate-500 hover:text-slate-300'
              }`}
              title={cat.label}
            >
              <CategoryIcon category={cat.id} className="h-3 w-3 shrink-0" />
              <span>{cat.shortLabel}</span>
              <span className="font-mono-tech text-[10px] opacity-75">
                {countByCat[cat.id] || 0}
              </span>
            </button>
          );
        })}

        {activeCategories.length < CATEGORIES.length && (
          <button
            type="button"
            onClick={setAllCategories}
            className="rounded-xl border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            Alle
          </button>
        )}

        <button
          type="button"
          onClick={toggleFilterDock}
          className="ml-auto flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          title="Filterleiste einklappen"
          aria-label="Filterleiste einklappen"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Row 2: Admin & GeoMeta Layer Toggles + Importance */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
        <span className="mr-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Layer:
        </span>

        <button
          id="toggle-provinces"
          type="button"
          onClick={toggleProvinces}
          className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
            showProvinces
              ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
              : 'border-white/10 bg-slate-900/50 text-slate-400 hover:text-slate-200'
          }`}
          title="Provinz-Grenzen ein-/ausblenden (Hotkey: P)"
        >
          Provinzen (38)
        </button>

        <button
          id="toggle-kabupatens"
          type="button"
          onClick={toggleKabupatens}
          className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
            showKabupatens
              ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
              : 'border-white/10 bg-slate-900/50 text-slate-400 hover:text-slate-200'
          }`}
          title="Kabupaten- & Kota-Grenzen ein-/ausblenden (Hotkey: K)"
        >
          Kabupatens (515)
        </button>

        <button
          type="button"
          onClick={toggleMetaPolygons}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
            showMetaPolygons
              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
              : 'border-white/10 bg-slate-900/50 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Hexagon className="h-3 w-3" />
          Polygone
        </button>

        <button
          type="button"
          onClick={toggleMetaPins}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
            showMetaPins
              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
              : 'border-white/10 bg-slate-900/50 text-slate-400 hover:text-slate-200'
          }`}
        >
          <MapPin className="h-3 w-3" />
          Pins
        </button>

        <span className="mx-1 hidden h-4 w-px bg-white/10 sm:inline-block" />

        {/* Importance selector */}
        <div className="flex items-center rounded-lg border border-white/10 bg-slate-900/60 p-0.5">
          {(['all', 'must-know', 'pro', 'niche'] as Array<ClueImportance | 'all'>).map((imp) => (
            <button
              key={imp}
              type="button"
              onClick={() => setImportanceFilter(imp)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition cursor-pointer ${
                importanceFilter === imp
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {imp === 'all' ? 'Alle' : imp === 'must-know' ? 'Must-Know' : imp === 'pro' ? 'Pro' : 'Niche'}
            </button>
          ))}
        </div>

        {/* Semantic Zoom Auto vs Show All */}
        <button
          type="button"
          onClick={toggleSemanticZoom}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
            enforceSemanticZoom
              ? 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
              : 'border-white/10 bg-slate-900/50 text-slate-400 hover:text-slate-200'
          }`}
          title="Semantic Zoom: Blendet Detail-Clues abhängig vom Zoom-Level ein"
        >
          <Sparkles className="h-3 w-3" />
          <span>{enforceSemanticZoom ? 'Semantic Zoom' : 'Alle Zooms'}</span>
        </button>

        <button
          type="button"
          onClick={toggleOnlyFavorites}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
            onlyFavorites
              ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
              : 'border-white/10 bg-slate-900/50 text-slate-400 hover:text-slate-200'
          }`}
          title="Nur persönliche Favoriten anzeigen"
        >
          <Star className={`h-3 w-3 ${onlyFavorites ? 'fill-amber-300' : ''}`} />
          <span>{favoriteCount}</span>
        </button>
      </div>
    </div>
  );
}
