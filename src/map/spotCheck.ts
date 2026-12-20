import type { LoadedCountryDataset } from '../data/countries/registry';
import type { AdminFeatureProperties } from '../types/admin';
import type { Clue } from '../types/clue';
import type { LicensePlatePrefix } from '../types/country';
import { haversineKm } from './geoUtils';

export interface SpotCheckResult {
  coords: [number, number]; // [lng, lat]
  inCountry: boolean;
  province: AdminFeatureProperties | null;
  kabupaten: AdminFeatureProperties | null;
  licensePlates: LicensePlatePrefix[];
  localClues: Clue[];
  regionalClues: Clue[];
  nationalClues: Clue[];
}

function pointInRing(pt: [number, number], ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > pt[1] !== yj > pt[1] &&
      pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInGeoJsonGeometry(pt: [number, number], geom: GeoJSON.Geometry): boolean {
  if (geom.type === 'Polygon') {
    if (!pointInRing(pt, geom.coordinates[0])) return false;
    for (let h = 1; h < geom.coordinates.length; h++) {
      if (pointInRing(pt, geom.coordinates[h])) return false;
    }
    return true;
  }
  if (geom.type === 'MultiPolygon') {
    for (const poly of geom.coordinates) {
      if (!poly[0]) continue;
      if (pointInRing(pt, poly[0])) {
        let inHole = false;
        for (let h = 1; h < poly.length; h++) {
          if (pointInRing(pt, poly[h])) {
            inHole = true;
            break;
          }
        }
        if (!inHole) return true;
      }
    }
  }
  return false;
}

let cachedProvincesFc: GeoJSON.FeatureCollection | null = null;
let cachedKabupatensFc: GeoJSON.FeatureCollection | null = null;

async function loadGeoJsonCached(
  kind: 'provinces' | 'kabupatens',
): Promise<GeoJSON.FeatureCollection | null> {
  if (kind === 'provinces' && cachedProvincesFc) return cachedProvincesFc;
  if (kind === 'kabupatens' && cachedKabupatensFc) return cachedKabupatensFc;
  try {
    const mod =
      kind === 'provinces'
        ? await import('../data/countries/id/provinces.geojson?raw')
        : await import('../data/countries/id/kabupatens.geojson?raw');
    const fc = JSON.parse(mod.default) as GeoJSON.FeatureCollection;
    if (kind === 'provinces') cachedProvincesFc = fc;
    else cachedKabupatensFc = fc;
    return fc;
  } catch {
    return null;
  }
}

function inBbox(pt: [number, number], bbox: [number, number, number, number]): boolean {
  return pt[0] >= bbox[0] && pt[0] <= bbox[2] && pt[1] >= bbox[1] && pt[1] <= bbox[3];
}

export function parseLatLngInput(raw: string): [number, number] | null {
  const cleaned = raw.trim().replace(/[()]/g, '');
  const parts = cleaned.split(/[,\s;]+/).filter(Boolean);
  if (parts.length !== 2) return null;
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lng, lat];
}

export async function analyzeSpot(
  coords: [number, number],
  dataset: LoadedCountryDataset,
  hint?: { provinceId?: string; kabupatenId?: string },
): Promise<SpotCheckResult> {
  let province: AdminFeatureProperties | null = null;
  let kabupaten: AdminFeatureProperties | null = null;

  if (hint?.kabupatenId) {
    kabupaten = dataset.adminIndex.kabupatens.find((k) => k.id === hint.kabupatenId) || null;
  }
  if (hint?.provinceId) {
    province = dataset.adminIndex.provinces.find((p) => p.id === hint.provinceId) || null;
  }

  // Exact Point-in-Polygon lookup when not provided via map click
  if (!kabupaten) {
    const kabFc = await loadGeoJsonCached('kabupatens');
    if (kabFc) {
      for (const f of kabFc.features) {
        const props = f.properties as AdminFeatureProperties | null;
        if (!props || !f.geometry) continue;
        if (props.bbox && !inBbox(coords, props.bbox)) continue;
        if (pointInGeoJsonGeometry(coords, f.geometry)) {
          kabupaten = props;
          break;
        }
      }
    }
  }

  if (kabupaten && !province && kabupaten.provinceId) {
    province =
      dataset.adminIndex.provinces.find((p) => p.id === kabupaten?.provinceId) || null;
  }

  if (!province) {
    const provFc = await loadGeoJsonCached('provinces');
    if (provFc) {
      for (const f of provFc.features) {
        const props = f.properties as AdminFeatureProperties | null;
        if (!props || !f.geometry) continue;
        if (props.bbox && !inBbox(coords, props.bbox)) continue;
        if (pointInGeoJsonGeometry(coords, f.geometry)) {
          province = props;
          break;
        }
      }
    }
  }

  // Soft nearest-coastal fallback (within 35 km of an Indonesian kabupaten) for coastal Street View points
  if (!kabupaten && !province) {
    let bestKab: AdminFeatureProperties | null = null;
    let bestDist = Infinity;
    for (const k of dataset.adminIndex.kabupatens) {
      const d = haversineKm(coords, k.center);
      if (d < bestDist) {
        bestDist = d;
        bestKab = k;
      }
    }
    if (bestKab && bestDist <= 65) {
      kabupaten = bestKab;
      province =
        dataset.adminIndex.provinces.find((p) => p.id === bestKab?.provinceId) || null;
    }
  }

  const inCountry = Boolean(province || kabupaten);
  const provId = province?.id;
  const kabId = kabupaten?.id;
  const islandGroup = province?.islandGroup || kabupaten?.islandGroup;

  const licensePlates = provId
    ? dataset.meta.licensePlateSystem.prefixes.filter((lp) =>
        lp.provinceIds?.includes(provId),
      )
    : [];

  const localClues: Clue[] = [];
  const regionalClues: Clue[] = [];
  const nationalClues: Clue[] = [];

  if (inCountry) {
    for (const clue of dataset.clues) {
      const matchesKab = Boolean(kabId && clue.kabupatenIds?.includes(kabId));
      const matchesProv = Boolean(provId && clue.provinceIds?.includes(provId));
      const matchesIsland = Boolean(
        islandGroup && clue.islandGroup === islandGroup && clue.scope === 'regional',
      );
      const nearPoint = haversineKm(coords, clue.focusPoint) <= 95;

      if (clue.scope === 'local' && (matchesKab || (matchesProv && nearPoint))) {
        localClues.push(clue);
      } else if (matchesKab) {
        localClues.push(clue);
      } else if (clue.scope === 'regional' && (matchesProv || matchesIsland)) {
        regionalClues.push(clue);
      } else if (clue.scope === 'national') {
        nationalClues.push(clue);
      } else if (matchesProv) {
        regionalClues.push(clue);
      }
    }
  }

  return {
    coords,
    inCountry,
    province,
    kabupaten,
    licensePlates,
    localClues,
    regionalClues,
    nationalClues,
  };
}
