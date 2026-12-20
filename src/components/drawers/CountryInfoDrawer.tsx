import { useMemo, useState } from 'react';
import {
  Car,
  Compass,
  Filter,
  Globe,
  Info,
  MapPin,
  Search,
  Shield,
  X,
} from 'lucide-react';
import type { LoadedCountryDataset } from '../../data/countries/registry';
import { useMapStore } from '../../store/useMapStore';
import { useUiStore } from '../../store/useUiStore';

interface CountryInfoDrawerProps {
  dataset: LoadedCountryDataset;
}

const ISLAND_GROUPS = [
  'Alle',
  'Sumatra',
  'Java',
  'Bali & Nusa Tenggara',
  'Kalimantan',
  'Sulawesi',
  'Maluku',
  'Papua',
];

export function CountryInfoDrawer({ dataset }: CountryInfoDrawerProps) {
  const {
    countryDrawerOpen,
    countryDrawerTab,
    setCountryDrawerOpen,
    openCountryDrawerTab,
  } = useUiStore();

  const {
    selectAdmin,
    selectedAdminId,
    selectedProvinceFilter,
    setSelectedProvinceFilter,
    requestFlyTo,
    setShowProvinces,
    setShowKabupatens,
  } = useMapStore();

  const [adminSearch, setAdminSearch] = useState('');
  const [islandFilter, setIslandFilter] = useState('Alle');
  const [plateSearch, setPlateSearch] = useState('');

  const { meta, adminIndex } = dataset;

  const filteredProvinces = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return adminIndex.provinces.filter((p) => {
      if (islandFilter !== 'Alle' && p.islandGroup !== islandFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.altNames || []).some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [adminIndex.provinces, adminSearch, islandFilter]);

  const filteredKabupatens = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return adminIndex.kabupatens.filter((k) => {
      if (islandFilter !== 'Alle' && k.islandGroup !== islandFilter) return false;
      if (!q) return true;
      return (
        k.name.toLowerCase().includes(q) ||
        (k.provinceName || '').toLowerCase().includes(q)
      );
    });
  }, [adminIndex.kabupatens, adminSearch, islandFilter]);

  const filteredPlates = useMemo(() => {
    const q = plateSearch.trim().toLowerCase();
    return meta.licensePlateSystem.prefixes.filter((lp) => {
      if (islandFilter !== 'Alle' && lp.islandGroup !== islandFilter) return false;
      if (!q) return true;
      return (
        lp.code.toLowerCase().includes(q) ||
        lp.region.toLowerCase().includes(q) ||
        lp.islandGroup.toLowerCase().includes(q)
      );
    });
  }, [meta.licensePlateSystem.prefixes, plateSearch, islandFilter]);

  if (!countryDrawerOpen) return null;

  return (
    <aside
      id="country-info-drawer"
      className="glass-panel-strong animate-slide-left pointer-events-auto fixed bottom-28 left-3 top-16 z-30 flex w-[calc(100vw-1.5rem)] max-w-[348px] flex-col overflow-hidden rounded-2xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-white/10 p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {meta.iso2.toUpperCase()}
            </span>
            <h2 className="font-display text-lg font-bold text-white">{meta.nameDe}</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {meta.nativeName} · {adminIndex.provinceCount} Provinzen · {adminIndex.kabupatenCount} Kabupatens
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCountryDrawerOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Länder-Drawer schließen"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 border-b border-white/10 bg-slate-950/40 p-1.5 text-[11px]">
        {[
          { id: 'overview', label: 'Infos', icon: Info },
          { id: 'plates', label: 'Plates', icon: Car },
          { id: 'provinces', label: `Prov (${adminIndex.provinceCount})`, icon: Shield },
          { id: 'kabupatens', label: `Kab (${adminIndex.kabupatenCount})`, icon: MapPin },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = countryDrawerTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                openCountryDrawerTab(
                  tab.id as 'overview' | 'plates' | 'provinces' | 'kabupatens',
                )
              }
              className={`flex items-center justify-center gap-1 rounded-xl py-1.5 font-medium transition cursor-pointer ${
                active
                  ? 'bg-emerald-500/20 text-emerald-200'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3 w-3 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {countryDrawerTab === 'overview' && (
          <div className="space-y-4 text-xs">
            {/* Compact Stat Grid */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Hauptstadt', value: meta.capital },
                { label: 'Einwohner', value: meta.population },
                { label: 'Fläche', value: `${meta.areaKm2.toLocaleString('de-DE')} km²` },
                {
                  label: 'Verkehr',
                  value: meta.drivingSide === 'left' ? 'Linksverkehr (LHT)' : 'Rechtsverkehr (RHT)',
                },
                { label: 'Währung', value: `${meta.currency.code} (${meta.currency.symbol})` },
                { label: 'Vorwahl / TLD', value: `${meta.callingCode} · ${meta.tld}` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/8 bg-slate-900/60 p-2.5"
                >
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    {stat.label}
                  </div>
                  <div className="mt-0.5 font-semibold text-slate-100">{stat.value}</div>
                </div>
              ))}
            </div>

            {/* Languages & Scripts */}
            <div className="rounded-xl border border-white/8 bg-slate-900/50 p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                <Globe className="h-3.5 w-3.5 text-emerald-400" />
                Sprachen & Schrift
              </div>
              <p className="text-slate-300 leading-relaxed">
                <b>Sprachen:</b> {meta.languages.join(', ')}
              </p>
              <p className="mt-1 text-slate-400 leading-relaxed">
                <b>Schriften:</b> {meta.scripts.join(' · ')}
              </p>
            </div>

            {/* Google Car Meta */}
            <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Google-Car & Coverage-Meta
              </div>
              <ul className="space-y-1.5 text-slate-200 leading-relaxed">
                {meta.googleCarMeta.map((tip, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* General Champion Tips */}
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Champion Quick-Rules
              </div>
              <ul className="space-y-1.5 text-slate-200 leading-relaxed">
                {meta.generalTips.map((tip, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {countryDrawerTab === 'plates' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-3">
              <div className="font-semibold text-white">{meta.licensePlateSystem.format}</div>
              <p className="mt-1 leading-relaxed text-slate-400">
                {meta.licensePlateSystem.colorNote}
              </p>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={plateSearch}
                onChange={(e) => setPlateSearch(e.target.value)}
                placeholder="Präfix oder Stadt suchen (z. B. DK, B, Malang)..."
                className="w-full rounded-xl border border-white/10 bg-slate-900/70 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-400 focus:border-emerald-400/50 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {ISLAND_GROUPS.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setIslandFilter(grp)}
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-medium transition cursor-pointer ${
                    islandFilter === grp
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-white/5 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              {filteredPlates.map((lp) => (
                <button
                  key={lp.code}
                  type="button"
                  onClick={() => {
                    const firstPid = lp.provinceIds?.[0];
                    const prov = adminIndex.provinces.find((p) => p.id === firstPid);
                    if (prov) {
                      setShowProvinces(true);
                      selectAdmin(prov.id, 1);
                      requestFlyTo({ bbox: prov.bbox });
                    }
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-white/8 bg-slate-900/55 p-2.5 text-left transition hover:border-emerald-400/40 hover:bg-slate-900 cursor-pointer"
                >
                  <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-slate-950 font-mono-tech text-xs font-bold text-white">
                    {lp.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-100">{lp.region}</div>
                    <div className="text-[10px] text-slate-400">{lp.islandGroup}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {(countryDrawerTab === 'provinces' || countryDrawerTab === 'kabupatens') && (
          <div className="space-y-3 text-xs">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder={
                  countryDrawerTab === 'provinces'
                    ? 'Provinz suchen (z. B. Jawa Barat, NTT)...'
                    : 'Kabupaten oder Kota suchen (z. B. Garut, Sumba Timur)...'
                }
                className="w-full rounded-xl border border-white/10 bg-slate-900/70 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-400 focus:border-emerald-400/50 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {ISLAND_GROUPS.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setIslandFilter(grp)}
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-medium transition cursor-pointer ${
                    islandFilter === grp
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-white/5 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>

            <div className="text-[11px] text-slate-400">
              {countryDrawerTab === 'provinces'
                ? `${filteredProvinces.length} von ${adminIndex.provinceCount} Provinzen`
                : `${filteredKabupatens.length} von ${adminIndex.kabupatenCount} Kabupatens & Kota`}{' '}
              · Klick fliegt direkt hin
            </div>

            <div className="space-y-1">
              {(countryDrawerTab === 'provinces'
                ? filteredProvinces
                : filteredKabupatens
              ).map((item) => {
                const isSelected = selectedAdminId === item.id;
                const isProvFiltered =
                  item.level === 1 && selectedProvinceFilter === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2 transition ${
                      isSelected || isProvFiltered
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-white'
                        : 'border-white/5 bg-slate-900/45 text-slate-200 hover:border-white/20 hover:bg-slate-900/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (item.level === 1) {
                          setShowProvinces(true);
                        } else {
                          setShowKabupatens(true);
                        }
                        selectAdmin(item.id, item.level);
                        requestFlyTo({ bbox: item.bbox });
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="truncate font-medium">{item.name}</div>
                      <div className="truncate text-[10px] text-slate-400">
                        {item.level === 2
                          ? `${item.adminType} · ${item.provinceName}`
                          : item.islandGroup}
                      </div>
                    </button>

                    {item.level === 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const next = isProvFiltered ? null : item.id;
                          setSelectedProvinceFilter(next);
                          if (next) {
                            setShowProvinces(true);
                            selectAdmin(item.id, 1);
                            requestFlyTo({ bbox: item.bbox });
                          }
                        }}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition cursor-pointer ${
                          isProvFiltered
                            ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:border-sky-400/40 hover:text-white'
                        }`}
                        title="Nur Clues dieser Provinz auf der Karte anzeigen"
                      >
                        <Filter className="h-3 w-3" />
                        <span>{isProvFiltered ? 'Aktiv' : 'Clues'}</span>
                      </button>
                    ) : (
                      <Compass className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
