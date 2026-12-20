import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GitCompareArrows,
  Globe2,
  MapPin,
  NotebookPen,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { Clue } from '../../types/clue';
import { useMapStore } from '../../store/useMapStore';
import { useUiStore } from '../../store/useUiStore';
import { useUserStore } from '../../store/useUserStore';
import { CategoryBadge, ImportanceBadge } from '../common/CategoryBadge';
import { ClueImageCard } from '../common/ClueVisualFallback';
import { IndonesiaMiniMap } from '../common/IndonesiaMiniMap';

interface ClueDetailDrawerProps {
  clues: Clue[];
}

export function ClueDetailDrawer({ clues }: ClueDetailDrawerProps) {
  const selectedClueId = useMapStore((s) => s.selectedClueId);
  const selectClue = useMapStore((s) => s.selectClue);
  const appMode = useUiStore((s) => s.appMode);
  const openLightbox = useUiStore((s) => s.openLightbox);
  const openCompareWithClue = useUiStore((s) => s.openCompareWithClue);

  const {
    favoriteClueIds,
    masteredClueIds,
    notesByClueId,
    toggleFavorite,
    toggleMastered,
    setClueNote,
  } = useUserStore();

  if (appMode === 'quiz' || !selectedClueId) return null;
  const clue = clues.find((c) => c.id === selectedClueId);
  if (!clue) return null;

  const isFav = favoriteClueIds.includes(clue.id);
  const isMastered = masteredClueIds.includes(clue.id);
  const note = notesByClueId[clue.id] || '';

  return (
    <aside
      id="clue-detail-drawer"
      className="glass-panel-strong animate-slide-right pointer-events-auto fixed bottom-14 right-3 top-16 z-30 flex w-[calc(100vw-1.5rem)] max-w-[384px] flex-col overflow-hidden rounded-2xl"
    >
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryBadge category={clue.category} compact />
            <ImportanceBadge importance={clue.importance} />
            <span className="rounded-full bg-white/5 px-2 py-0.5 font-mono-tech text-[10px] text-slate-400">
              {clue.scope === 'local'
                ? 'Lokal'
                : clue.scope === 'regional'
                  ? 'Regional'
                  : 'Landesweit'}
            </span>
          </div>
          <h2 className="mt-2 font-display text-lg font-bold leading-snug text-white">
            {clue.title}
          </h2>
          {clue.technicalName && (
            <div className="mt-0.5 font-mono-tech text-[11px] text-cyan-300/90">
              {clue.technicalName}
            </div>
          )}
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-300">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{clue.regionLabel}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => selectClue(null)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Detailkarte schließen"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
        {/* Image Gallery */}
        {clue.images.length > 0 && (
          <div className="space-y-2">
            {clue.images.map((img, i) => (
              <ClueImageCard
                key={i}
                image={img}
                category={clue.category}
                title={clue.title}
                heightClass="h-40"
                onZoom={() =>
                  openLightbox({
                    image: img,
                    title: clue.title,
                    regionLabel: clue.regionLabel,
                  })
                }
              />
            ))}
          </div>
        )}

        {/* Real-Boundary Distribution Mini-Map (as sketched!) */}
        <IndonesiaMiniMap clue={clue} heightClass="h-28" />

        {/* Quick Action Row */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => toggleFavorite(clue.id)}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-medium transition cursor-pointer ${
              isFav
                ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                : 'border-white/10 bg-slate-900/60 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-300' : ''}`} />
            <span>{isFav ? 'Favorit' : 'Merken'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleMastered(clue.id)}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-medium transition cursor-pointer ${
              isMastered
                ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200'
                : 'border-white/10 bg-slate-900/60 text-slate-300 hover:bg-white/10'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{isMastered ? 'Gelernt' : 'Lernen'}</span>
          </button>

          <button
            type="button"
            onClick={() => openCompareWithClue(clue.id, clues)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 py-2 text-[11px] font-medium text-cyan-200 transition hover:bg-cyan-500/20 cursor-pointer"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            <span>Vergleichen</span>
          </button>
        </div>

        {/* Summary */}
        <div className="rounded-xl border border-white/8 bg-slate-900/55 p-3 leading-relaxed text-slate-200">
          {clue.summary}
        </div>

        {/* Rich Background: Why does this exist here? */}
        {clue.background && (
          <div className="rounded-xl border border-sky-400/20 bg-sky-500/6 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              <BookOpen className="h-3.5 w-3.5" />
              Hintergrund · Warum gibt es das hier?
            </div>
            <p className="leading-relaxed text-slate-200">{clue.background}</p>
          </div>
        )}

        {/* Pro Tips */}
        {clue.proTips.length > 0 && (
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Champion Pro-Tipps
            </div>
            <ul className="space-y-1.5 leading-relaxed text-slate-200">
              {clue.proTips.map((tip, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Global Context / Other GeoGuessr Countries */}
        {clue.globalContext && (
          <div className="rounded-xl border border-white/10 bg-slate-900/65 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              <Globe2 className="h-3.5 w-3.5 text-cyan-300" />
              Weltweite Verbreitung & Abgrenzung
            </div>
            <p className="leading-relaxed text-slate-300">{clue.globalContext}</p>
          </div>
        )}

        {/* Exceptions */}
        {clue.exceptions && (
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/8 p-3">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Ausnahmen & Verwechslungsgefahr
            </div>
            <p className="leading-relaxed text-amber-100/90">{clue.exceptions}</p>
          </div>
        )}

        {/* Personal Note */}
        <div className="rounded-xl border border-white/10 bg-slate-900/55 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-300">
            <span className="flex items-center gap-1.5">
              <NotebookPen className="h-3.5 w-3.5 text-slate-400" />
              Eigene Notiz (lokal gespeichert)
            </span>
          </div>
          <textarea
            value={note}
            onChange={(e) => setClueNote(clue.id, e.target.value)}
            rows={2}
            placeholder="z. B. Merkhilfe oder eigene Street-View-Beobachtung..."
            className="w-full resize-none rounded-lg border border-white/10 bg-slate-950/70 p-2 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-400/50 focus:outline-none"
          />
        </div>

        {/* Tags */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          {clue.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-slate-400"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>

      {/* Footer CTA: Direct Google Street View Link */}
      {clue.streetViewUrl && (
        <div className="border-t border-white/10 bg-slate-950/60 p-3">
          <a
            href={clue.streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400"
          >
            <span>Beispiel-Spot in Google Street View öffnen</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </aside>
  );
}
