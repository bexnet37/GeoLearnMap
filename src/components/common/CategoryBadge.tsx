import {
  Building2,
  Camera,
  Languages,
  Milestone,
  Route,
  Signpost,
  Trees,
  UtilityPole,
} from 'lucide-react';
import { CATEGORY_MAP, IMPORTANCE_META } from '../../data/categories';
import type { ClueCategory, ClueImportance } from '../../types/clue';

export function CategoryIcon({
  category,
  className = 'h-3.5 w-3.5',
}: {
  category: ClueCategory;
  className?: string;
}) {
  switch (category) {
    case 'vegetation':
      return <Trees className={className} />;
    case 'bollards':
      return <Milestone className={className} />;
    case 'poles':
      return <UtilityPole className={className} />;
    case 'architecture':
      return <Building2 className={className} />;
    case 'signs':
      return <Signpost className={className} />;
    case 'roads':
      return <Route className={className} />;
    case 'language':
      return <Languages className={className} />;
    case 'coverage':
      return <Camera className={className} />;
  }
}

export function CategoryBadge({
  category,
  compact = false,
}: {
  category: ClueCategory;
  compact?: boolean;
}) {
  const cfg = CATEGORY_MAP[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${cfg.bgClass} ${cfg.textClass}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: cfg.color }}
      />
      <span>{compact ? cfg.shortLabel : cfg.label}</span>
    </span>
  );
}

export function ImportanceBadge({ importance }: { importance: ClueImportance }) {
  const meta = IMPORTANCE_META[importance];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${meta.bgClass} ${meta.textClass}`}
    >
      {meta.label}
    </span>
  );
}
