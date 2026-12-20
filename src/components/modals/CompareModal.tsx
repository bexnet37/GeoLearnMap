import {
  AlertTriangle,
  ArrowLeftRight,
  ExternalLink,
  GitCompareArrows,
  Globe2,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORY_MAP } from '../../data/categories';
import { useUiStore } from '../../store/useUiStore';
import type { Clue } from '../../types/clue';
import { CategoryBadge, ImportanceBadge } from '../common/CategoryBadge';
import { ClueImageGallery } from '../common/ClueVisualFallback';
import { IndonesiaMiniMap } from '../common/IndonesiaMiniMap';

interface CompareModalProps {
  clues: Clue[];
}

const COMPARE_PRESETS: Array<{ label: string; left: string; right: string }> = [
  {
    label: 'Dächer: Minangkabau vs. Lake Toba (Batak)',
    left: 'id-minangkabau-roofs',
    right: 'id-lake-toba-samosir',
  },
  {
    label: 'Masten: Nord-Sumatra vs. West-Sumatra',
    left: 'id-north-sumatra-poles',
    right: 'id-west-sumatra-poles',
  },
  {
    label: 'Masten: Nord-Sulawesi U-Mast vs. Nusa-Mast',
    left: 'id-northern-sulawesi-u-poles',
    right: 'id-nusa-tenggara-poles',
  },
  {
    label: 'Masten: West-Java Chile vs. Zentral-Java Trident',
    left: 'id-west-java-chile-poles',
    right: 'id-central-java-trident-poles',
  },
  {
    label: 'Stelzen: Kalimantan vs. Bugis (Sulawesi)',
    left: 'id-stilt-houses-kalimantan-sumatra',
    right: 'id-bugis-sulawesi-houses',
  },
];

export function CompareModal({ clues }: CompareModalProps) {
  const {
    compareModalOpen,
    compareSlots,
    setCompareModalOpen,
    setCompareSlot,
    openLightbox,
  } = useUiStore();

  if (!compareModalOpen) return null;

  const clueA = clues.find((c) => c.id === compareSlots[0]) || clues[0];
  const clueB =
    clues.find((c) => c.id === compareSlots[1]) ||
    clues.find((c) => c.category === clueA.category && c.id !== clueA.id) ||
    clues[1] ||
    clues[0];

  const sameCategoryAsA = clues.filter(
    (c) => c.category === clueA.category && c.id !== clueA.id,
  );
  const otherCategoriesThanA = clues.filter((c) => c.category !== clueA.category);

  const handleSelectSlotA = (newId: string) => {
    setCompareSlot(0, newId);
    const nextA = clues.find((c) => c.id === newId);
    // Automatically pair Slot B with a tactical comparison partner from the SAME category!
    if (nextA && clueB.category !== nextA.category) {
      const sameCatPartner = clues.find(
        (c) => c.category === nextA.category && c.id !== nextA.id,
      );
      if (sameCatPartner) {
        setCompareSlot(1, sameCatPartner.id);
      }
    }
  };

  const swapSlots = () => {
    setCompareSlot(0, clueB.id);
    setCompareSlot(1, clueA.id);
  };

  return (
    <div
      id="compare-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md md:p-6"
      onClick={() => setCompareModalOpen(false)}
    >
      <div
        className="glass-panel-strong animate-fade-scale flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/20 text-cyan-300">
              <GitCompareArrows className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Vergleichs-Modus (Kategorie-fokussiert)
              </h2>
              <p className="text-[11px] text-slate-400">
                Vergleiche zwei Clues derselben Kategorie (z. B. Dach vs. Dach, Mast vs. Mast) direkt nebeneinander.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={swapSlots}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Tauschen
            </button>
            <button
              type="button"
              onClick={() => setCompareModalOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Vergleich schließen"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Same-Category Quick Presets */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 bg-slate-950/40 px-5 py-2 text-[11px]">
          <span className="mr-1 font-semibold uppercase tracking-wider text-slate-400">
            Duelle:
          </span>
          {COMPARE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setCompareSlot(0, p.left);
                setCompareSlot(1, p.right);
              }}
              className="rounded-lg border border-white/10 bg-slate-900/70 px-2.5 py-1 text-slate-200 transition hover:border-cyan-400/40 hover:text-white cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Split-Screen Columns */}
        <div className="grid flex-1 grid-cols-1 divide-y divide-white/10 overflow-y-auto md:grid-cols-2 md:divide-x md:divide-y-0">
          {[
            { slot: 0 as const, clue: clueA },
            { slot: 1 as const, clue: clueB },
          ].map(({ slot, clue }) => (
            <div key={slot} className="space-y-3.5 p-5 text-xs">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {slot === 0
                    ? 'Clue A auswählen'
                    : `Vergleichspartner B (${CATEGORY_MAP[clueA.category].shortLabel} bevorzugt)`}
                </label>

                {slot === 0 ? (
                  <select
                    value={clue.id}
                    onChange={(e) => handleSelectSlotA(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none cursor-pointer"
                  >
                    {clues.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        [{CATEGORY_MAP[opt.category].shortLabel}] {opt.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={clue.id}
                    onChange={(e) => setCompareSlot(1, e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none cursor-pointer"
                  >
                    {sameCategoryAsA.length > 0 && (
                      <optgroup
                        label={`Gleiche Kategorie: ${CATEGORY_MAP[clueA.category].label} (Empfohlen)`}
                      >
                        {sameCategoryAsA.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.title} ({opt.regionLabel})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Weitere Kategorien">
                      {otherCategoriesThanA.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          [{CATEGORY_MAP[opt.category].shortLabel}] {opt.title}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <CategoryBadge category={clue.category} compact />
                  <ImportanceBadge importance={clue.importance} />
                </div>
                <h3 className="mt-1.5 font-display text-base font-bold text-white">
                  {clue.title}
                </h3>
                {clue.technicalName && (
                  <div className="mt-0.5 font-mono-tech text-[11px] text-cyan-300/90">
                    {clue.technicalName}
                  </div>
                )}
                <div className="mt-0.5 flex items-center gap-1 text-emerald-300">
                  <MapPin className="h-3 w-3" />
                  <span>{clue.regionLabel}</span>
                </div>
              </div>

              {clue.images.length > 0 && (
                <ClueImageGallery
                  key={clue.id}
                  images={clue.images}
                  category={clue.category}
                  title={clue.title}
                  heightClass="h-44"
                  onOpenLightbox={(i) =>
                    openLightbox({
                      image: clue.images[i],
                      images: clue.images,
                      initialIndex: i,
                      title: clue.title,
                      regionLabel: clue.regionLabel,
                    })
                  }
                />
              )}

              {/* Exact Real-Boundary Distribution Mini-Map */}
              <IndonesiaMiniMap clue={clue} heightClass="h-32" />

              <p className="rounded-xl border border-white/8 bg-slate-900/55 p-3 leading-relaxed text-slate-200">
                {clue.summary}
              </p>

              {clue.subPoints && clue.subPoints.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-violet-400/20 bg-violet-500/6 p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                    Varianten & Details
                  </div>
                  {clue.subPoints.map((sp, i) => (
                    <div key={i} className="text-[11px] leading-relaxed text-slate-200">
                      <span className="font-semibold text-white">{sp.title}: </span>
                      <span className="text-slate-300">{sp.detail}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  Erkennungsmerkmale
                </div>
                <ul className="space-y-1 leading-relaxed text-slate-200">
                  {clue.proTips.map((tip, i) => (
                    <li key={i} className="flex gap-1.5">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {clue.globalContext && (
                <div className="rounded-xl border border-white/10 bg-slate-900/60 p-2.5 text-slate-300">
                  <div className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase text-cyan-300">
                    <Globe2 className="h-3 w-3" />
                    Weltweite Abgrenzung
                  </div>
                  {clue.globalContext}
                </div>
              )}

              {clue.exceptions && (
                <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-2.5 text-amber-100/90">
                  <div className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase text-amber-300">
                    <AlertTriangle className="h-3 w-3" />
                    Ausnahme
                  </div>
                  {clue.exceptions}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {clue.streetViewUrl && (
                  <a
                    href={clue.streetViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    <span>Street View</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {(clue.referenceLinks || []).slice(0, 2).map((lnk, i) => (
                  <a
                    key={lnk.url + i}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-400/40 hover:text-white"
                  >
                    <span className="max-w-[180px] truncate">{lnk.label}</span>
                    <ExternalLink className="h-3 w-3 text-sky-400" />
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
