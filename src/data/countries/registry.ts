import type { AdminIndex } from '../../types/admin';
import type { Clue } from '../../types/clue';
import type { CountryMeta, WorldCountryEntry } from '../../types/country';
import worldCountriesData from '../worldCountries.json';
import idProvincesUrl from './id/provinces.geojson?url';
import idKabupatensUrl from './id/kabupatens.geojson?url';

export interface LoadedCountryDataset {
  meta: CountryMeta;
  clues: Clue[];
  adminIndex: AdminIndex;
  provincesGeoJsonUrl: string;
  kabupatensGeoJsonUrl: string;
}

export const WORLD_COUNTRIES: WorldCountryEntry[] = worldCountriesData as WorldCountryEntry[];

const datasetCache = new Map<string, Promise<LoadedCountryDataset>>();

export function getWorldCountry(iso2: string): WorldCountryEntry | undefined {
  return WORLD_COUNTRIES.find((c) => c.iso2 === iso2.toLowerCase());
}

export function loadCountryDataset(iso2: string): Promise<LoadedCountryDataset> {
  const key = iso2.toLowerCase();
  const cached = datasetCache.get(key);
  if (cached) return cached;

  const loader = (async (): Promise<LoadedCountryDataset> => {
    switch (key) {
      case 'id': {
        const [metaMod, cluesMod, adminIdxMod] = await Promise.all([
          import('./id/meta.json'),
          import('./id/clues.json'),
          import('./id/adminIndex.json'),
        ]);
        return {
          meta: metaMod.default as CountryMeta,
          clues: cluesMod.default as Clue[],
          adminIndex: adminIdxMod.default as AdminIndex,
          provincesGeoJsonUrl: idProvincesUrl,
          kabupatensGeoJsonUrl: idKabupatensUrl,
        };
      }
      default:
        throw new Error(`Country dataset "${iso2}" is not yet active.`);
    }
  })();

  datasetCache.set(key, loader);
  return loader;
}
