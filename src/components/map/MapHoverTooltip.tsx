import { useMapStore } from '../../store/useMapStore';
import { CategoryBadge, ImportanceBadge } from '../common/CategoryBadge';

export function MapHoverTooltip() {
  const hovered = useMapStore((s) => s.hoveredFeature);
  if (!hovered) return null;

  return (
    <div
      className="pointer-events-none fixed z-40 max-w-xs -translate-x-1/2 -translate-y-full rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-xs shadow-2xl backdrop-blur-md"
      style={{
        left: hovered.x,
        top: Math.max(70, hovered.y - 14),
      }}
    >
      <div className="flex items-center gap-2">
        <span className="font-semibold text-white">{hovered.title}</span>
        {hovered.kind === 'country' && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
              hovered.status === 'active'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-slate-700/80 text-slate-300'
            }`}
          >
            {hovered.status === 'active' ? 'Aktiv' : 'Geplant'}
          </span>
        )}
      </div>

      {hovered.subtitle && (
        <p className="mt-0.5 text-[11px] leading-snug text-slate-300">{hovered.subtitle}</p>
      )}

      {hovered.kind === 'clue' && hovered.category && (
        <div className="mt-1.5 flex items-center gap-1.5">
          <CategoryBadge category={hovered.category} compact />
          {hovered.importance && <ImportanceBadge importance={hovered.importance} />}
        </div>
      )}
    </div>
  );
}
