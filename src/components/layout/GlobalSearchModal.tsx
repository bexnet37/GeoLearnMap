import { useEffect, useMemo, useRef, useState } from 'react';
import { Car, MapPin, Search, Shield, X } from 'lucide-react';
import type { LoadedCountryDataset } from '../../data/countries/registry';
import { useMapStore } from '../../store/useMapStore';
import { useUiStore } from '../../store/useUiStore';
import { CategoryBadge } from '../common/CategoryBadge';

interface GlobalSearchModalProps {
  dataset: LoadedCountryDataset;
}

export function GlobalSearchModal({ dataset }: GlobalSearchModalProps) {
  const open = useUiStore((s) => s.searchModalOpen);
  const setOpen = useUiStore((s) => s.setSearchModalOpen);
  const setAppMode = useUiStore((s) => s.setAppMode);

  const { selectClue, selectAdmin, requestFlyTo, setShowProvinces, setShowKabupatens } =
    useMapStore();

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchedClues = dataset.clues
      .filter((c) => {
        if (!q) return c.importance === 'must-know';
        return (
          c.title.toLowerCase().includes(q) ||
          c.regionLabel.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .slice(0, 6);

    const matchedProvinces = dataset.adminIndex.provinces
      .filter((p) => {
        if (!q) return false;
        return (
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          (p.altNames || []).some((a) => a.toLowerCase().includes(q))
        );
      })
      .slice(0, 5);

    const matchedKabupatens = dataset.adminIndex.kabupatens
      .filter((k) => {
        if (!q) return false;
        return (
          k.name.toLowerCase().includes(q) ||
          (k.provinceName || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 8);

    const matchedPlates = dataset.meta.licensePlateSystem.prefixes
      .filter((lp) => {
        if (!q) return false;
        return (
          lp.code.toLowerCase() === q ||
          lp.code.toLowerCase().startsWith(q) ||
          lp.region.toLowerCase().includes(q)
        );
      })
      .slice(0, 5);

    return { matchedClues, matchedProvinces, matchedKabupatens, matchedPlates };
  }, [query, dataset]);

  if (!open) return null;

  const hasAny =
    results.matchedClues.length > 0 ||
    results.matchedProvinces.length > 0 ||
    results.matchedKabupatens.length > 0 ||
    results.matchedPlates.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 px-4 pt-20 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="glass-panel-strong animate-fade-scale w-full max-w-2xl overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <Search className="h-4 w-4 text-emerald-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suche Metas (Sumba, Minangkabau), Provinzen (Jawa Barat), 515 Kabupatens oder Kennzeichen (DK, B)..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto p-3 space-y-4">
          {!hasAny && (
            <div className="py-10 text-center text-sm text-slate-400">
              Keine Treffer für „{query}“. Versuche z. B. <span className="text-slate-200">Sumba</span>,{' '}
              <span className="text-slate-200">Toraja</span>, <span className="text-slate-200">Garut</span>{' '}
              oder <span className="text-slate-200">DK</span>.
            </div>
          )}

          {results.matchedClues.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {query ? 'GeoGuessr Metas' : 'Empfohlene Must-Know Metas'}
              </div>
              <div className="space-y-1">
                {results.matchedClues.map((clue) => (
                  <button
                    key={clue.id}
                    type="button"
                    onClick={() => {
                      setAppMode('explore');
                      selectClue(clue.id);
                      requestFlyTo({
                        center: clue.focusPoint,
                        zoom: clue.focusZoom || 8,
                      });
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-white/10 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-white">
                        {clue.title}
                      </div>
                      <div className="truncate text-xs text-slate-400">{clue.regionLabel}</div>
                    </div>
                    <CategoryBadge category={clue.category} compact />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedProvinces.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                Provinzen (Ebene 1)
              </div>
              <div className="space-y-1">
                {results.matchedProvinces.map((prov) => (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => {
                      setAppMode('explore');
                      setShowProvinces(true);
                      selectAdmin(prov.id, 1);
                      requestFlyTo({ bbox: prov.bbox });
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-white/10 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Shield className="h-3.5 w-3.5 text-sky-400" />
                      <div>
                        <div className="text-sm font-medium text-white">{prov.name}</div>
                        <div className="text-xs text-slate-400">
                          Provinsi · {prov.islandGroup}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-tech text-[11px] text-slate-400">{prov.id}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedKabupatens.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                Kabupatens & Kota (Ebene 2)
              </div>
              <div className="space-y-1">
                {results.matchedKabupatens.map((kab) => (
                  <button
                    key={kab.id}
                    type="button"
                    onClick={() => {
                      setAppMode('explore');
                      setShowKabupatens(true);
                      selectAdmin(kab.id, 2);
                      requestFlyTo({ bbox: kab.bbox });
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-white/10 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin className="h-3.5 w-3.5 text-amber-400" />
                      <div>
                        <div className="text-sm font-medium text-white">{kab.name}</div>
                        <div className="text-xs text-slate-400">
                          {kab.adminType} · {kab.provinceName}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">{kab.islandGroup}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedPlates.length > 0 && (
            <div>
              <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-rose-400">
                Kennzeichen-Präfixe
              </div>
              <div className="space-y-1">
                {results.matchedPlates.map((lp) => (
                  <button
                    key={lp.code}
                    type="button"
                    onClick={() => {
                      const firstProvId = lp.provinceIds?.[0];
                      const prov = dataset.adminIndex.provinces.find((p) => p.id === firstProvId);
                      setAppMode('explore');
                      if (prov) {
                        setShowProvinces(true);
                        selectAdmin(prov.id, 1);
                        requestFlyTo({ bbox: prov.bbox });
                      }
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-white/10 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Car className="h-3.5 w-3.5 text-rose-400" />
                      <div>
                        <div className="text-sm font-medium text-white">{lp.region}</div>
                        <div className="text-xs text-slate-400">{lp.islandGroup}</div>
                      </div>
                    </div>
                    <span className="rounded-md border border-white/25 bg-slate-950 px-2 py-0.5 font-mono-tech text-xs font-bold text-white">
                      {lp.code}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
