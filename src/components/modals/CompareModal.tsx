import {
  AlertTriangle,
  ArrowLeftRight,
  ExternalLink,
  GitCompareArrows,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORY_MAP } from '../../data/categories';
import { INDONESIA_SVG_PATHS } from '../../data/countries/id/outlinePaths';
import { useUiStore } from '../../store/useUiStore';
import type { Clue, ClueGeometry } from '../../types/clue';
import { CategoryBadge, ImportanceBadge } from '../common/CategoryBadge';
import { ClueImageCard } from '../common/ClueVisualFallback';

interface CompareModalProps {
  clues: Clue[];
}

const COMPARE_PRESETS: Array<{ label: string; left: string; right: string }> = [
  {
    label: 'Minangkabau vs. Toraja',
    left: 'id-minangkabau-roofs',
    right: 'id-toraja-tongkonan',
  },
  {
    label: 'Beton- vs. Metall-Mast',
    left: 'id-pln-concrete-poles',
    right: 'id-pln-metal-striped-poles',
  },
  {
    label: 'Kalimantan vs. Bugis Stelzen',
    left: 'id-stilt-houses-kalimantan-sumatra',
    right: 'id-bugis-sulawesi-houses',
  },
  {
    label: 'Sumba Savanne vs. Ölpalmen',
    left: 'id-north-sumba-savanna',
    right: 'id-oil-palm-sumatra-kalimantan',
  },
];

// Equirectangular projection tuned to Indonesia (94.5E..141.5E, 6.8N..11.5S)
const SVG_W = 420;
const SVG_H = 165;
const MIN_LNG = 94.5;
const MAX_LNG = 141.5;
const MAX_LAT = 6.8;
const MIN_LAT = -11.5;

function project([lng, lat]: [number, number]): [number, number] {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * SVG_W;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * SVG_H;
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

function geometryToSvgPath(geom: GeoJSON.Polygon | GeoJSON.MultiPolygon | ClueGeometry): string {
  if (geom.type === 'Point') return '';
  const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  const parts: string[] = [];
  for (const poly of polygons) {
    for (const ring of poly) {
      if (ring.length < 3) continue;
      const step = ring.length > 60 ? 2 : 1;
      let d = '';
      for (let i = 0; i < ring.length; i += step) {
        const [x, y] = project(ring[i] as [number, number]);
        d += i === 0 ? `M${x},${y}` : `L${x},${y}`;
      }
      parts.push(`${d}Z`);
    }
  }
  return parts.join(' ');
}

function MiniDistributionMap({ clue }: { clue: Clue }) {
  const cat = CATEGORY_MAP[clue.category];
  const cluePath = clue.geometry.type !== 'Point' ? geometryToSvgPath(clue.geometry) : '';
  const [fx, fy] = project(clue.focusPoint);

  return (
    <div className="relative h-32 w-full overflow-hidden rounded-xl border border-white/10 bg-[#07101f]">
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="h-full w-full">
        {/* Subtle equator line */}
        <line x1="0" y1="61" x2={SVG_W} y2="61" stroke="#1e293b" strokeWidth="0.7" strokeDasharray="3 3" />
        {/* Exact Indonesian Archipelago Provinces (148 island rings) */}
        <g fill="#1e293b" stroke="#475569" strokeWidth="0.55">
          {INDONESIA_SVG_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        {/* Clue Polygon footprint */}
        {cluePath && (
          <path
            d={cluePath}
            fill={cat.fillColor}
            fillOpacity="0.45"
            stroke={cat.color}
            strokeWidth="1.6"
          />
        )}
        {/* Focus Point Halo + Marker */}
        <circle cx={fx} cy={fy} r="10" fill={cat.color} opacity="0.25" />
        <circle cx={fx} cy={fy} r="4.5" fill={cat.color} stroke="#ffffff" strokeWidth="1.5" />
      </svg>
      <div className="pointer-events-none absolute left-2 top-2 rounded-md border border-white/10 bg-slate-950/80 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-sm">
        Verbreitung: {clue.regionLabel}
      </div>
    </div>
  );
}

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
  const clueB = clues.find((c) => c.id === compareSlots[1]) || clues[1] || clues[0];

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
                Vergleichs-Modus (Side-by-Side)
              </h2>
              <p className="text-[11px] text-slate-400">
                Lege zwei beliebige Clues, Dächer, Masten oder Regionen direkt nebeneinander.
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

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 bg-slate-950/40 px-5 py-2 text-[11px]">
          <span className="mr-1 font-semibold uppercase tracking-wider text-slate-400">
            Klassiker:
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
                  Clue {slot === 0 ? 'A' : 'B'} auswählen
                </label>
                <select
                  value={clue.id}
                  onChange={(e) => setCompareSlot(slot, e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none cursor-pointer"
                >
                  {clues.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.title} ({opt.regionLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <CategoryBadge category={clue.category} compact />
                  <ImportanceBadge importance={clue.importance} />
                </div>
                <h3 className="mt-1.5 font-display text-base font-bold text-white">
                  {clue.title}
                </h3>
                <div className="mt-0.5 flex items-center gap-1 text-emerald-300">
                  <MapPin className="h-3 w-3" />
                  <span>{clue.regionLabel}</span>
                </div>
              </div>

              {clue.images[0] && (
                <ClueImageCard
                  image={clue.images[0]}
                  category={clue.category}
                  title={clue.title}
                  heightClass="h-40"
                  onZoom={() =>
                    openLightbox({
                      image: clue.images[0],
                      title: clue.title,
                      regionLabel: clue.regionLabel,
                    })
                  }
                />
              )}

              {/* Zero-WebGL-Context Tactical SVG Distribution Mini-Map */}
              <MiniDistributionMap clue={clue} />

              <p className="rounded-xl border border-white/8 bg-slate-900/55 p-3 leading-relaxed text-slate-200">
                {clue.summary}
              </p>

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

              {clue.exceptions && (
                <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-2.5 text-amber-100/90">
                  <div className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase text-amber-300">
                    <AlertTriangle className="h-3 w-3" />
                    Ausnahme
                  </div>
                  {clue.exceptions}
                </div>
              )}

              {clue.streetViewUrl && (
                <a
                  href={clue.streetViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 hover:text-sky-200"
                >
                  <span>In Google Street View ansehen</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
