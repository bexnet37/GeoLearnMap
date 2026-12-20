import type { ClueCategory, ClueImportance } from '../types/clue';

export interface CategoryConfig {
  id: ClueCategory;
  label: string;
  shortLabel: string;
  color: string;
  fillColor: string;
  bgClass: string;
  textClass: string;
  ringClass: string;
}

export const CATEGORIES: CategoryConfig[] = [
  {
    id: 'vegetation',
    label: 'Vegetation & Landschaft',
    shortLabel: 'Vegetation',
    color: '#10b981',
    fillColor: '#059669',
    bgClass: 'bg-emerald-500/15',
    textClass: 'text-emerald-300',
    ringClass: 'ring-emerald-400/40',
  },
  {
    id: 'bollards',
    label: 'Bollards',
    shortLabel: 'Bollards',
    color: '#f59e0b',
    fillColor: '#d97706',
    bgClass: 'bg-amber-500/15',
    textClass: 'text-amber-300',
    ringClass: 'ring-amber-400/40',
  },
  {
    id: 'poles',
    label: 'Masten & Stromleitungen',
    shortLabel: 'Masten',
    color: '#06b6d4',
    fillColor: '#0891b2',
    bgClass: 'bg-cyan-500/15',
    textClass: 'text-cyan-300',
    ringClass: 'ring-cyan-400/40',
  },
  {
    id: 'architecture',
    label: 'Architektur & Dächer',
    shortLabel: 'Architektur',
    color: '#a855f7',
    fillColor: '#9333ea',
    bgClass: 'bg-purple-500/15',
    textClass: 'text-purple-300',
    ringClass: 'ring-purple-400/40',
  },
  {
    id: 'signs',
    label: 'Schilder & Kennzeichen',
    shortLabel: 'Schilder',
    color: '#f43f5e',
    fillColor: '#e11d48',
    bgClass: 'bg-rose-500/15',
    textClass: 'text-rose-300',
    ringClass: 'ring-rose-400/40',
  },
  {
    id: 'roads',
    label: 'Straßen & Markierungen',
    shortLabel: 'Straßen',
    color: '#fb923c',
    fillColor: '#ea580c',
    bgClass: 'bg-orange-500/15',
    textClass: 'text-orange-300',
    ringClass: 'ring-orange-400/40',
  },
  {
    id: 'language',
    label: 'Sprache & Kabupaten-Clues',
    shortLabel: 'Kabupaten',
    color: '#38bdf8',
    fillColor: '#0284c7',
    bgClass: 'bg-sky-500/15',
    textClass: 'text-sky-300',
    ringClass: 'ring-sky-400/40',
  },
  {
    id: 'coverage',
    label: 'Coverage / Auto-Meta',
    shortLabel: 'Coverage',
    color: '#eab308',
    fillColor: '#ca8a04',
    bgClass: 'bg-yellow-500/15',
    textClass: 'text-yellow-300',
    ringClass: 'ring-yellow-400/40',
  },
];

export const CATEGORY_MAP: Record<ClueCategory, CategoryConfig> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ClueCategory, CategoryConfig>,
);

export const ALL_CATEGORY_IDS: ClueCategory[] = CATEGORIES.map((c) => c.id);

export const IMPORTANCE_META: Record<
  ClueImportance,
  { label: string; bgClass: string; textClass: string }
> = {
  'must-know': {
    label: 'Must-Know',
    bgClass: 'bg-emerald-500/20',
    textClass: 'text-emerald-200',
  },
  pro: {
    label: 'Pro',
    bgClass: 'bg-sky-500/20',
    textClass: 'text-sky-200',
  },
  niche: {
    label: 'Niche',
    bgClass: 'bg-amber-500/20',
    textClass: 'text-amber-200',
  },
};
