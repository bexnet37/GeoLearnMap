import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Car,
  CheckCircle2,
  Compass,
  ExternalLink,
  Filter,
  GitCompareArrows,
  Globe2,
  GraduationCap,
  LayoutGrid,
  Link2,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Video,
} from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import type { LoadedCountryDataset } from '../../data/countries/registry';
import { useMapStore } from '../../store/useMapStore';
import { useUiStore, type CountryGuideAnchor } from '../../store/useUiStore';
import { useUserStore } from '../../store/useUserStore';
import type { Clue, ClueCategory, ClueImportance } from '../../types/clue';
import { CategoryBadge, ImportanceBadge } from '../common/CategoryBadge';
import { ClueImageGallery } from '../common/ClueVisualFallback';

interface CountryGuideViewProps {
  dataset: LoadedCountryDataset;
}

const ANCHOR_TABS: Array<{ id: CountryGuideAnchor; label: string }> = [
  { id: 'overview', label: 'Übersicht & Coverage' },
  { id: 'must-know', label: '🟢 Einfach (Must-Know)' },
  { id: 'pro', label: '🟡 Medium (Pro)' },
  { id: 'niche', label: '🔴 Schwer (Niche)' },
  { id: 'admin', label: 'Kennzeichen & Admin' },
  { id: 'links', label: 'Link-Sammlung' },
];

const DIFFICULTY_SECTIONS: Array<{
  id: ClueImportance;
  anchor: CountryGuideAnchor;
  badge: string;
  title: string;
  subtitle: string;
  accentBorder: string;
  accentBg: string;
  accentText: string;
}> = [
  {
    id: 'must-know',
    anchor: 'must-know',
    badge: '🟢 EINFACH · MUST-KNOW',
    title: 'Grundlagen & Instant-Clues',
    subtitle:
      'Die wichtigsten Erkennungsmerkmale für Indonesien und die großen Inseln — sofort anwendbar in jeder Runde.',
    accentBorder: 'border-emerald-400/30',
    accentBg: 'bg-emerald-500/10',
    accentText: 'text-emerald-300',
  },
  {
    id: 'pro',
    anchor: 'pro',
    badge: '🟡 MEDIUM · PRO',
    title: 'Regionale Unterscheidungen & Provinz-Splits',
    subtitle:
      'Spezifische Strommasten, Dachformen, Pflanzen, Böden und Warnklappen für sichere Provinz-Guesses.',
    accentBorder: 'border-amber-400/30',
    accentBg: 'bg-amber-500/10',
    accentText: 'text-amber-300',
  },
  {
    id: 'niche',
    anchor: 'niche',
    badge: '🔴 SCHWER · NICHE',
    title: 'Champion-Details, Mikro-Metas & Saison-Splits',
    subtitle:
      'Kabupaten-Spezialitäten, seltene lokale Bauformen, Tuk-Tuks, Sticker-Codes und 2023–2025 Saison-Coverage.',
    accentBorder: 'border-rose-400/30',
    accentBg: 'bg-rose-500/10',
    accentText: 'text-rose-300',
  },
];

const ISLAND_OPTIONS = [
  'Alle Inseln',
  'Landesweit',
  'Sumatra',
  'Java',
  'Kalimantan',
  'Sulawesi',
  'Bali & Nusa Tenggara',
  'Maluku',
  'Papua',
];

export function CountryGuideView({ dataset }: CountryGuideViewProps) {
  const { meta, clues, adminIndex } = dataset;

  const countryGuideOpen = useUiStore((s) => s.countryGuideOpen);
  const countryGuideAnchor = useUiStore((s) => s.countryGuideAnchor);
  const setCountryGuideOpen = useUiStore((s) => s.setCountryGuideOpen);
  const setAppMode = useUiStore((s) => s.setAppMode);
  const openLightbox = useUiStore((s) => s.openLightbox);
  const openCompareWithClue = useUiStore((s) => s.openCompareWithClue);
  const showToast = useUiStore((s) => s.showToast);

  const selectClue = useMapStore((s) => s.selectClue);
  const selectAdmin = useMapStore((s) => s.selectAdmin);
  const requestFlyTo = useMapStore((s) => s.requestFlyTo);
  const setShowProvinces = useMapStore((s) => s.setShowProvinces);
  const setShowKabupatens = useMapStore((s) => s.setShowKabupatens);
  const activeCategoriesOnMap = useMapStore((s) => s.activeCategories);
  const toggleCategoryOnMap = useMapStore((s) => s.toggleCategory);
  const setSelectedProvinceFilter = useMapStore((s) => s.setSelectedProvinceFilter);

  const { favoriteClueIds, masteredClueIds, toggleFavorite, toggleMastered } = useUserStore();

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Guide-local filters
  const [selectedCategories, setSelectedCategories] = useState<ClueCategory[]>([]);
  const [difficultyFilter, setDifficultyFilter] = useState<ClueImportance | 'all'>('all');
  const [islandFilter, setIslandFilter] = useState<string>('Alle Inseln');
  const [provinceFilter, setProvinceFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [progressFilter, setProgressFilter] = useState<'all' | 'unlearned' | 'learned' | 'favorites'>('all');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');

  // Admin sub-section state
  const [adminTab, setAdminTab] = useState<'plates' | 'provinces' | 'kabupatens'>('plates');
  const [adminQuery, setAdminQuery] = useState('');

  // Scroll to requested anchor when Guide opens
  useEffect(() => {
    if (!countryGuideOpen) return;
    const targetId = `guide-section-${countryGuideAnchor}`;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [countryGuideOpen, countryGuideAnchor]);

  const provinceNameById = useMemo(
    () => new Map(adminIndex.provinces.map((p) => [p.id, p.name])),
    [adminIndex.provinces],
  );
  const kabupatenNameById = useMemo(
    () => new Map(adminIndex.kabupatens.map((k) => [k.id, k.name])),
    [adminIndex.kabupatens],
  );

  // Filter clues according to all Guide controls
  const filteredClues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clues.filter((clue) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(clue.category)) {
        return false;
      }
      if (difficultyFilter !== 'all' && clue.importance !== difficultyFilter) {
        return false;
      }
      if (islandFilter !== 'Alle Inseln') {
        const clueIsland = clue.islandGroup || '';
        if (islandFilter === 'Landesweit') {
          if (clue.scope !== 'national' && clueIsland !== 'Landesweit') return false;
        } else if (!clueIsland.toLowerCase().includes(islandFilter.toLowerCase())) {
          return false;
        }
      }
      if (provinceFilter) {
        if (clue.scope !== 'national' && !(clue.provinceIds || []).includes(provinceFilter)) {
          return false;
        }
      }
      if (progressFilter === 'learned' && !masteredClueIds.includes(clue.id)) return false;
      if (progressFilter === 'unlearned' && masteredClueIds.includes(clue.id)) return false;
      if (progressFilter === 'favorites' && !favoriteClueIds.includes(clue.id)) return false;

      if (q) {
        const haystack = [
          clue.title,
          clue.shortLabel,
          clue.subtitle || '',
          clue.technicalName || '',
          clue.regionLabel,
          clue.islandGroup || '',
          clue.summary,
          clue.background || '',
          clue.globalContext || '',
          clue.exceptions || '',
          ...clue.proTips,
          ...(clue.subPoints || []).flatMap((sp) => [sp.title, sp.detail]),
          ...clue.tags,
          ...(clue.provinceIds || []).map((pid) => provinceNameById.get(pid) || ''),
          ...(clue.kabupatenIds || []).map((kid) => kabupatenNameById.get(kid) || ''),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    clues,
    selectedCategories,
    difficultyFilter,
    islandFilter,
    provinceFilter,
    progressFilter,
    searchQuery,
    masteredClueIds,
    favoriteClueIds,
    provinceNameById,
    kabupatenNameById,
  ]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of clues) counts[c.category] = (counts[c.category] || 0) + 1;
    return counts;
  }, [clues]);

  const filteredPlates = useMemo(() => {
    const q = adminQuery.trim().toLowerCase();
    if (!q) return meta.licensePlateSystem.prefixes;
    return meta.licensePlateSystem.prefixes.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q) ||
        p.islandGroup.toLowerCase().includes(q),
    );
  }, [meta.licensePlateSystem.prefixes, adminQuery]);

  const filteredProvinces = useMemo(() => {
    const q = adminQuery.trim().toLowerCase();
    if (!q) return adminIndex.provinces;
    return adminIndex.provinces.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.islandGroup.toLowerCase().includes(q),
    );
  }, [adminIndex.provinces, adminQuery]);

  const filteredKabupatens = useMemo(() => {
    const q = adminQuery.trim().toLowerCase();
    if (!q) return adminIndex.kabupatens.slice(0, 120);
    return adminIndex.kabupatens
      .filter(
        (k) =>
          k.name.toLowerCase().includes(q) ||
          (k.provinceName || '').toLowerCase().includes(q),
      )
      .slice(0, 150);
  }, [adminIndex.kabupatens, adminQuery]);

  const kabupatenCountByProvince = useMemo(() => {
    const map = new Map<string, number>();
    for (const k of adminIndex.kabupatens) {
      if (k.provinceId) map.set(k.provinceId, (map.get(k.provinceId) || 0) + 1);
    }
    return map;
  }, [adminIndex.kabupatens]);

  if (!countryGuideOpen) return null;

  const masteredCount = clues.filter((c) => masteredClueIds.includes(c.id)).length;
  const progressPct = clues.length > 0 ? Math.round((masteredCount / clues.length) * 100) : 0;

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    difficultyFilter !== 'all' ||
    islandFilter !== 'Alle Inseln' ||
    provinceFilter !== '' ||
    searchQuery.trim() !== '' ||
    progressFilter !== 'all';

  const resetAllFilters = () => {
    setSelectedCategories([]);
    setDifficultyFilter('all');
    setIslandFilter('Alle Inseln');
    setProvinceFilter('');
    setSearchQuery('');
    setProgressFilter('all');
  };

  const toggleCategoryChip = (cat: ClueCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat],
    );
  };

  const scrollToSection = (anchor: CountryGuideAnchor) => {
    const el = document.getElementById(`guide-section-${anchor}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShowClueOnMap = (clue: Clue) => {
    // Ensure the clue's category is enabled on the map so it appears cleanly
    if (!activeCategoriesOnMap.includes(clue.category)) {
      toggleCategoryOnMap(clue.category);
    }
    setSelectedProvinceFilter(null);
    setAppMode('explore');
    setCountryGuideOpen(false);
    selectClue(clue.id);
    requestFlyTo({
      center: clue.focusPoint,
      zoom: clue.focusZoom ?? Math.max(clue.minZoom + 1.2, 7.2),
      pitch: 0,
    });
    showToast(`📍 ${clue.title} auf Karte fokussiert`);
  };

  const handleShowProvinceOnMap = (provinceId: string) => {
    const prov = adminIndex.provinces.find((p) => p.id === provinceId);
    if (!prov) return;
    setAppMode('explore');
    setCountryGuideOpen(false);
    setShowProvinces(true);
    selectAdmin(prov.id, 1);
    requestFlyTo({ bbox: prov.bbox });
    showToast(`Provinz ${prov.name} fokussiert`);
  };

  const handleShowKabupatenOnMap = (kabupatenId: string) => {
    const kab = adminIndex.kabupatens.find((k) => k.id === kabupatenId);
    if (!kab) return;
    setAppMode('explore');
    setCountryGuideOpen(false);
    setShowKabupatens(true);
    selectAdmin(kab.id, 2);
    requestFlyTo({ bbox: kab.bbox });
    showToast(`${kab.name} (${kab.provinceName || kab.provinceId || ''}) fokussiert`);
  };

  return (
    <div
      id="country-guide-view"
      ref={scrollContainerRef}
      className="fixed inset-0 z-40 overflow-y-auto bg-slate-950/98 text-slate-100 backdrop-blur-xl select-text"
    >
      {/* 1. STICKY TOP-BAR */}
      <div className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-11 items-center justify-center rounded-lg bg-gradient-to-b from-rose-600 from-50% to-slate-100 to-50% font-mono-tech text-[11px] font-black text-slate-950 shadow ring-1 ring-white/20">
              {meta.iso2.toUpperCase()}
            </span>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-tight text-white">
                  {meta.nameDe} · Länder-Guide
                </h1>
                <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-300 sm:inline">
                  Alpha 1.2 · {clues.length} Metas
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {meta.nativeName} · Plonk-It-Style Komplettguide gespeist aus unseren Atlas-Daten
              </p>
            </div>
          </div>

          {/* Learning Progress + Back-to-Map CTA */}
          <div className="flex items-center gap-3">
            <div
              id="guide-learning-progress"
              className="hidden items-center gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 sm:flex"
            >
              <GraduationCap className="h-4 w-4 text-emerald-300" />
              <div className="leading-tight">
                <div className="font-mono-tech text-[11px] font-bold text-emerald-200">
                  {masteredCount} / {clues.length} Metas gelernt ({progressPct}%)
                </div>
                <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              id="btn-guide-back-map"
              type="button"
              onClick={() => setCountryGuideOpen(false)}
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 cursor-pointer"
            >
              <MapIcon className="h-4 w-4" />
              <span>Zur interaktiven Karte</span>
            </button>
          </div>
        </div>

        {/* Anchor Jump Navigation */}
        <div className="border-t border-white/5 bg-slate-900/50">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 md:px-6">
            {ANCHOR_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id)}
                className="whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT CONTAINER */}
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 md:px-6">
        {/* 2. HERO & LÄNDER-STECKBRIEF */}
        <section id="guide-section-overview" className="scroll-mt-32 space-y-5">
          {/* Top Fact Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <FactTile label="Hauptstadt" value={meta.capital.split(' ')[0]} sub="Nusantara i. A." />
            <FactTile label="Einwohner" value={meta.population} sub={`${meta.areaKm2.toLocaleString('de-DE')} km²`} />
            <FactTile label="Verkehr" value="Linksverkehr" accent="text-emerald-300" sub="wie MY / TH" />
            <FactTile label="Währung" value={meta.currency.symbol} sub={meta.currency.code} />
            <FactTile label="Vorwahl / TLD" value={`${meta.callingCode}`} sub={meta.tld} />
            <FactTile label="Provinzen" value={`${adminIndex.provinceCount}`} sub="Provinsi" />
            <FactTile label="Kabupatens" value={`${adminIndex.kabupatenCount}`} sub="~417 mit SV" />
            <FactTile label="Favoriten" value={`${favoriteClueIds.length}`} accent="text-amber-300" sub="gespeichert" />
          </div>

          {/* Coverage Generations & Car Metas */}
          {meta.coverageGenerations && meta.coverageGenerations.length > 0 && (
            <div className="rounded-2xl border border-sky-400/20 bg-slate-900/65 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Car className="h-4 w-4 text-sky-400" />
                  <h2 className="font-display text-base font-bold text-white">
                    Street-View-Coverage, Kamera-Generationen & Auto-Metas
                  </h2>
                </div>
                <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 font-mono-tech text-[10px] text-sky-200">
                  Gen 3 · Gen 4 · Glitches · Spezial-Autos
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {meta.coverageGenerations.map((cg, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-white/10 bg-slate-950/65 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-white">
                        {cg.title}
                      </span>
                      {cg.badge && (
                        <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 font-mono-tech text-[10px] text-sky-300">
                          {cg.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {cg.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3-Column Tactical Quick-Reference: Instant-ID + Cardinal Directions + Postal Codes */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Instant-ID Tips */}
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Sparkles className="h-4 w-4" />
                Sofort-Indonesien-Erkennen
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
                {meta.generalTips.map((tip, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Cardinal Directions & Admin Terms */}
            {meta.cardinalDirections && (
              <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-4">
                <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                  <Compass className="h-4 w-4" />
                  Himmelsrichtungen & Adress-Vokabeln
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-xs">
                  {meta.cardinalDirections.map((d) => (
                    <div
                      key={d.indonesian}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-slate-950/55 px-2.5 py-1.5"
                    >
                      <div>
                        <span className="font-mono-tech font-bold text-cyan-200">
                          {d.indonesian}
                        </span>
                        <span className="ml-2 text-slate-200">= {d.german}</span>
                      </div>
                      <span className="truncate text-[10px] text-slate-400">{d.english}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Postal Code Zones */}
            {meta.postalCodeZones && (
              <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-4">
                <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Navigation className="h-4 w-4" />
                  5-stellige Postleitzahlen (1xxxx–9xxxx)
                </div>
                <div className="space-y-1.5 text-xs">
                  {meta.postalCodeZones.map((pz) => (
                    <div
                      key={pz.prefix}
                      className="flex items-start gap-2.5 rounded-lg border border-white/8 bg-slate-950/55 px-2.5 py-1.5"
                    >
                      <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-tech text-[11px] font-bold text-amber-200">
                        {pz.prefix}
                      </span>
                      <span className="leading-snug text-slate-300">{pz.region}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. STICKY FILTER & SEARCH BAR */}
        <section
          id="guide-filter-bar"
          className="sticky top-[94px] z-20 space-y-3 rounded-2xl border border-white/15 bg-slate-900/92 p-4 shadow-2xl backdrop-blur-xl"
        >
          {/* Row 1: Search + Difficulty + Island + Province + Layout */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="guide-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Guide durchsuchen (z. B. U-Bracket, Nias, Gorontalo, Ponorogo, Sumba)..."
                className="w-full rounded-xl border border-white/12 bg-slate-950/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-emerald-400/60 focus:outline-none"
              />
            </div>

            {/* Difficulty Filter */}
            <div className="flex items-center rounded-xl border border-white/10 bg-slate-950/75 p-0.5 text-[11px]">
              {(
                [
                  { id: 'all', label: 'Alle' },
                  { id: 'must-know', label: '🟢 Einfach' },
                  { id: 'pro', label: '🟡 Medium' },
                  { id: 'niche', label: '🔴 Schwer' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`guide-diff-${opt.id}`}
                  type="button"
                  onClick={() => setDifficultyFilter(opt.id)}
                  className={`rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
                    difficultyFilter === opt.id
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Island Filter */}
            <select
              id="guide-island-filter"
              value={islandFilter}
              onChange={(e) => setIslandFilter(e.target.value)}
              className="rounded-xl border border-white/12 bg-slate-950/80 px-2.5 py-2 text-xs text-slate-200 focus:border-emerald-400/60 focus:outline-none cursor-pointer"
            >
              {ISLAND_OPTIONS.map((isl) => (
                <option key={isl} value={isl}>
                  {isl}
                </option>
              ))}
            </select>

            {/* Province Filter */}
            <select
              id="guide-province-filter"
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              className="max-w-[190px] rounded-xl border border-white/12 bg-slate-950/80 px-2.5 py-2 text-xs text-slate-200 focus:border-emerald-400/60 focus:outline-none cursor-pointer"
            >
              <option value="">Alle Provinzen (38)</option>
              {adminIndex.provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {/* Progress Filter */}
            <select
              value={progressFilter}
              onChange={(e) =>
                setProgressFilter(e.target.value as 'all' | 'unlearned' | 'learned' | 'favorites')
              }
              className="rounded-xl border border-white/12 bg-slate-950/80 px-2.5 py-2 text-xs text-slate-200 focus:border-emerald-400/60 focus:outline-none cursor-pointer"
            >
              <option value="all">Status: Alle</option>
              <option value="unlearned">Noch ungelernt</option>
              <option value="learned">✓ Gelernt</option>
              <option value="favorites">★ Favoriten</option>
            </select>

            {/* Grid/List Toggle */}
            <div className="flex items-center rounded-xl border border-white/10 bg-slate-950/75 p-0.5">
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                className={`rounded-lg p-1.5 transition cursor-pointer ${
                  layoutMode === 'grid'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Grid-Ansicht"
                aria-label="Grid-Ansicht"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                className={`rounded-lg p-1.5 transition cursor-pointer ${
                  layoutMode === 'list'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Listen-Ansicht"
                aria-label="Listen-Ansicht"
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Row 2: Multi-Select Category Chips + Match Counter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                <Filter className="h-3 w-3" />
                Kategorien:
              </span>
              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  selectedCategories.length === 0
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Alle ({clues.length})
              </button>
              {CATEGORIES.map((cat) => {
                const active = selectedCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategoryChip(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                      active
                        ? 'border-white/40 bg-white/15 text-white shadow-sm'
                        : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span>{cat.shortLabel}</span>
                    <span className="font-mono-tech text-[10px] text-slate-400">
                      {categoryCounts[cat.id] || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono-tech text-[11px] text-slate-300">
                <strong className="text-emerald-300">{filteredClues.length}</strong> / {clues.length} Metas
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 4. STRUCTURED GUIDE BY DIFFICULTY TIERS */}
        {filteredClues.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-10 text-center">
            <p className="font-display text-base font-bold text-white">
              Keine Metas für diese Filterkombination gefunden
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Setze Suchbegriff, Kategorien oder Insel-Filter zurück, um alle {clues.length} Metas zu sehen.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Alle Filter zurücksetzen
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {DIFFICULTY_SECTIONS.map((sec) => {
              const sectionClues = filteredClues.filter((c) => c.importance === sec.id);
              if (sectionClues.length === 0) return null;

              return (
                <section
                  key={sec.id}
                  id={`guide-section-${sec.anchor}`}
                  className="scroll-mt-52 space-y-4"
                >
                  <div
                    className={`flex flex-wrap items-end justify-between gap-3 rounded-2xl border ${sec.accentBorder} ${sec.accentBg} px-5 py-4`}
                  >
                    <div>
                      <span className={`font-mono-tech text-[11px] font-bold ${sec.accentText}`}>
                        {sec.badge}
                      </span>
                      <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                        {sec.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-300">{sec.subtitle}</p>
                    </div>
                    <span className="rounded-xl border border-white/15 bg-slate-950/60 px-3 py-1.5 font-mono-tech text-xs font-bold text-white">
                      {sectionClues.length} {sectionClues.length === 1 ? 'Meta' : 'Metas'}
                    </span>
                  </div>

                  <div
                    className={
                      layoutMode === 'grid'
                        ? 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'
                        : 'space-y-4'
                    }
                  >
                    {sectionClues.map((clue) => (
                      <GuideClueCard
                        key={clue.id}
                        clue={clue}
                        layoutMode={layoutMode}
                        isFavorite={favoriteClueIds.includes(clue.id)}
                        isMastered={masteredClueIds.includes(clue.id)}
                        onToggleFavorite={() => toggleFavorite(clue.id)}
                        onToggleMastered={() => toggleMastered(clue.id)}
                        onShowOnMap={() => handleShowClueOnMap(clue)}
                        onCompare={() => openCompareWithClue(clue.id, clues)}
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
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* 5. INTEGRATED SECTION: KENNZEICHEN, PROVINZEN (38) & KABUPATENS (515) */}
        <section
          id="guide-section-admin"
          className="scroll-mt-32 space-y-4 rounded-2xl border border-white/12 bg-slate-900/65 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Kennzeichen, Provinzen ({adminIndex.provinceCount}) & Kabupatens ({adminIndex.kabupatenCount})
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {meta.licensePlateSystem.colorNote}
              </p>
            </div>

            <div className="flex items-center rounded-xl border border-white/10 bg-slate-950/75 p-1 text-xs">
              {(
                [
                  { id: 'plates', label: `Kennzeichen (${meta.licensePlateSystem.prefixes.length})` },
                  { id: 'provinces', label: `Provinzen (${adminIndex.provinceCount})` },
                  { id: 'kabupatens', label: `Kabupatens (${adminIndex.kabupatenCount})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAdminTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                    adminTab === t.id
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={adminQuery}
              onChange={(e) => setAdminQuery(e.target.value)}
              placeholder={
                adminTab === 'plates'
                  ? 'Kennzeichen oder Region suchen (z. B. DK, BK, DM, Bali)...'
                  : adminTab === 'provinces'
                    ? 'Provinz oder Insel suchen (z. B. Sulawesi, Aceh)...'
                    : 'Kabupaten oder Kota suchen (z. B. Sumba, Toraja, Pemalang)...'
              }
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </div>

          {adminTab === 'plates' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPlates.map((p) => (
                <div
                  key={p.code}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-slate-950/65 px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex min-w-[38px] items-center justify-center rounded-md border border-white/20 bg-slate-900 px-2 py-1 font-mono-tech text-xs font-bold text-white">
                      {p.code}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-100">{p.region}</div>
                      <div className="text-[10px] text-slate-400">{p.islandGroup}</div>
                    </div>
                  </div>
                  {p.provinceIds?.[0] && (
                    <button
                      type="button"
                      onClick={() => handleShowProvinceOnMap(p.provinceIds![0])}
                      className="shrink-0 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                      title="Auf Karte zeigen"
                    >
                      📍 Karte
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {adminTab === 'provinces' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProvinces.map((prov) => (
                <div
                  key={prov.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-slate-950/65 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">{prov.name}</div>
                    <div className="font-mono-tech text-[10px] text-slate-400">
                      {prov.id} · {prov.islandGroup} · {kabupatenCountByProvince.get(prov.id) ?? 0} Kab.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleShowProvinceOnMap(prov.id)}
                    className="shrink-0 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                  >
                    📍 Karte
                  </button>
                </div>
              ))}
            </div>
          )}

          {adminTab === 'kabupatens' && (
            <div className="space-y-2">
              {!adminQuery.trim() && (
                <p className="text-[11px] text-slate-400">
                  Zeige die ersten 120 von {adminIndex.kabupatenCount} Kabupatens & Kota — nutze das Suchfeld für sofortige Volltextsuche.
                </p>
              )}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {filteredKabupatens.map((kab) => (
                  <div
                    key={kab.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-slate-950/65 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-white">{kab.name}</div>
                      <div className="truncate text-[10px] text-slate-400">
                        {kab.provinceName} ({kab.provinceId})
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleShowKabupatenOnMap(kab.id)}
                      className="shrink-0 rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
                    >
                      📍 Karte
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 6. GLOBAL LINK COLLECTION */}
        {meta.resourceLinks && meta.resourceLinks.length > 0 && (
          <section
            id="guide-section-links"
            className="scroll-mt-32 space-y-4 rounded-2xl border border-sky-400/20 bg-slate-900/65 p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-sky-400" />
                <h2 className="font-display text-xl font-bold text-white">
                  Link-Sammlung, Videos, Docs & Trainings-Maps ({meta.resourceLinks.length})
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {meta.resourceLinks.map((lnk, i) => (
                <a
                  key={lnk.url + i}
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-white/10 bg-slate-950/70 p-3.5 transition hover:border-sky-400/45 hover:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-semibold uppercase text-sky-300">
                        {lnk.category === 'video' ? (
                          <Video className="h-3 w-3" />
                        ) : lnk.category === 'guide' ? (
                          <BookOpen className="h-3 w-3" />
                        ) : (
                          <Globe2 className="h-3 w-3" />
                        )}
                        {lnk.category}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-sky-300" />
                    </div>
                    <div className="mt-2 font-display text-sm font-bold text-white group-hover:text-sky-200">
                      {lnk.label}
                    </div>
                    {lnk.note && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{lnk.note}</p>
                    )}
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Footer Return CTA */}
        <div className="flex items-center justify-between border-t border-white/10 pb-8 pt-5 text-xs text-slate-400">
          <span>
            GeoMeta Atlas · Indonesien Länder-Guide ({clues.length} Metas, {adminIndex.provinceCount} Provinzen, {adminIndex.kabupatenCount} Kabupatens)
          </span>
          <button
            type="button"
            onClick={() => setCountryGuideOpen(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
          >
            <MapIcon className="h-3.5 w-3.5" />
            Zurück zur interaktiven Karte
          </button>
        </div>
      </div>
    </div>
  );
}

function FactTile({
  label,
  value,
  sub,
  accent = 'text-white',
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/70 p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </div>
      <div className={`mt-0.5 truncate font-display text-sm font-bold ${accent}`}>{value}</div>
      {sub && <div className="truncate text-[10px] text-slate-500">{sub}</div>}
    </div>
  );
}

function GuideClueCard({
  clue,
  layoutMode,
  isFavorite,
  isMastered,
  onToggleFavorite,
  onToggleMastered,
  onShowOnMap,
  onCompare,
  onOpenLightbox,
}: {
  clue: Clue;
  layoutMode: 'grid' | 'list';
  isFavorite: boolean;
  isMastered: boolean;
  onToggleFavorite: () => void;
  onToggleMastered: () => void;
  onShowOnMap: () => void;
  onCompare: () => void;
  onOpenLightbox: (index: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const isList = layoutMode === 'list';
  const hasDetails =
    (clue.subPoints && clue.subPoints.length > 0) ||
    Boolean(clue.background) ||
    Boolean(clue.globalContext) ||
    Boolean(clue.exceptions);

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border transition ${
        isMastered
          ? 'border-emerald-400/35 bg-emerald-950/15'
          : 'border-white/10 bg-slate-900/75 hover:border-white/20'
      } ${isList ? 'md:flex-row' : ''}`}
    >
      {/* Image Gallery Area */}
      {clue.images.length > 0 && (
        <div className={isList ? 'w-full shrink-0 p-3 md:w-80' : 'p-3 pb-0'}>
          <ClueImageGallery
            images={clue.images}
            category={clue.category}
            title={clue.title}
            heightClass={isList ? 'h-48' : 'h-44'}
            onOpenLightbox={onOpenLightbox}
          />
        </div>
      )}

      {/* Content Area */}
      <div className="flex flex-1 flex-col justify-between p-4 text-xs">
        <div className="space-y-2.5">
          {/* Badges Row */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <CategoryBadge category={clue.category} compact />
              <ImportanceBadge importance={clue.importance} />
              {clue.islandGroup && (
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                  {clue.islandGroup}
                </span>
              )}
            </div>

            {/* Learned + Favorite Quick Icons */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleFavorite}
                className={`rounded-lg border p-1.5 transition cursor-pointer ${
                  isFavorite
                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                    : 'border-white/10 bg-slate-950/60 text-slate-400 hover:text-amber-200'
                }`}
                title={isFavorite ? 'Aus Favoriten entfernen' : 'Als Favorit merken'}
                aria-label="Favorit umschalten"
              >
                <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-amber-300' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onToggleMastered}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition cursor-pointer ${
                  isMastered
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-emerald-400/40 hover:text-emerald-200'
                }`}
                title="Als gelernt markieren"
              >
                <CheckCircle2 className="h-3 w-3" />
                <span>{isMastered ? 'Gelernt ✓' : 'Lernen'}</span>
              </button>
            </div>
          </div>

          {/* Title & Region */}
          <div>
            <h3 className="font-display text-base font-bold leading-snug text-white">
              {clue.title}
            </h3>
            {clue.technicalName && (
              <div className="mt-0.5 font-mono-tech text-[11px] text-cyan-300/90">
                {clue.technicalName}
              </div>
            )}
            <div className="mt-1 flex items-center gap-1 text-[11px] text-emerald-300">
              <MapPin className="h-3 w-3 shrink-0" />
              <span>{clue.regionLabel}</span>
            </div>
          </div>

          {/* Summary */}
          <p className="leading-relaxed text-slate-200">{clue.summary}</p>

          {/* Sub-Points Preview / Full */}
          {clue.subPoints && clue.subPoints.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-violet-400/18 bg-violet-500/6 p-2.5">
              {(expanded ? clue.subPoints : clue.subPoints.slice(0, 2)).map((sp, i) => (
                <div key={i} className="leading-relaxed text-slate-200">
                  <span className="font-semibold text-violet-200">{sp.title}: </span>
                  <span className="text-slate-300">{sp.detail}</span>
                </div>
              ))}
              {!expanded && clue.subPoints.length > 2 && (
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="text-[11px] font-semibold text-violet-300 hover:text-violet-200 cursor-pointer"
                >
                  + {clue.subPoints.length - 2} weitere Detail-Varianten anzeigen...
                </button>
              )}
            </div>
          )}

          {/* Pro Tips */}
          {clue.proTips.length > 0 && (
            <ul className="space-y-1 rounded-xl border border-emerald-400/15 bg-emerald-500/5 p-2.5 text-[11px] leading-relaxed text-slate-200">
              {(expanded ? clue.proTips : clue.proTips.slice(0, 2)).map((tip, i) => (
                <li key={i} className="flex gap-1.5">
                  <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Expanded Extra Details (Background, Global Context, Exceptions) */}
          {expanded && (
            <div className="space-y-2">
              {clue.background && (
                <div className="rounded-xl border border-sky-400/20 bg-sky-500/6 p-2.5 text-[11px] leading-relaxed text-slate-200">
                  <strong className="text-sky-300">Hintergrund: </strong>
                  {clue.background}
                </div>
              )}
              {clue.globalContext && (
                <div className="rounded-xl border border-white/10 bg-slate-950/60 p-2.5 text-[11px] leading-relaxed text-slate-300">
                  <strong className="text-cyan-300">Abgrenzung: </strong>
                  {clue.globalContext}
                </div>
              )}
              {clue.exceptions && (
                <div className="flex gap-1.5 rounded-xl border border-amber-400/25 bg-amber-500/8 p-2.5 text-[11px] leading-relaxed text-amber-100/90">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>{clue.exceptions}</span>
                </div>
              )}
            </div>
          )}

          {hasDetails && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
            >
              {expanded ? '▲ Weniger Details' : '▼ Alle Details & Ausnahmen aufklappen'}
            </button>
          )}

          {/* Reference Links */}
          {clue.referenceLinks && clue.referenceLinks.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {clue.referenceLinks.map((lnk, i) => (
                <a
                  key={lnk.url + i}
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/25 bg-sky-500/10 px-2 py-1 text-[10px] font-medium text-sky-200 transition hover:border-sky-400/50 hover:bg-sky-500/20 hover:text-white"
                >
                  <span className="max-w-[200px] truncate">{lnk.label}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">
          <button
            type="button"
            onClick={onShowOnMap}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-400/35 transition hover:bg-emerald-500 hover:text-slate-950 cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Auf Karte zeigen</span>
          </button>

          {clue.streetViewUrl && (
            <a
              href={clue.streetViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-sky-400/30 bg-sky-500/15 px-2.5 py-2 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/25"
              title="Beispiel-Spot in Google Street View öffnen"
            >
              <span>Street View</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          <button
            type="button"
            onClick={onCompare}
            className="inline-flex items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/10 p-2 text-cyan-200 transition hover:bg-cyan-500/20 cursor-pointer"
            title="Im Vergleichs-Modus öffnen"
            aria-label="Vergleichen"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
