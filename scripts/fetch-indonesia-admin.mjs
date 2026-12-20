#!/usr/bin/env node
/**
 * Fetches official Indonesia ADM1 & ADM2 boundaries from geoBoundaries,
 * applies the 2022–2026 38-province Papua administrative reform,
 * performs topology-preserving simplification via TopoJSON for 60 FPS WebGL rendering,
 * and outputs:
 *   - src/data/countries/id/provinces.geojson (38 Provinsi)
 *   - src/data/countries/id/kabupatens.geojson (~514 Kabupaten & Kota)
 *   - src/data/countries/id/adminIndex.json (lightweight search/flyTo index)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as topojsonServer from 'topojson-server';
import * as topojsonSimplify from 'topojson-simplify';
import * as topojsonClient from 'topojson-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../src/data/countries/id');

const NON_ADMIN_NAMES = new Set([
  'Danau',
  'Danau Toba',
  'Hutan',
  'Waduk Cirata',
  'Waduk Kedungombo',
  'Waduk Jatiluhur',
]);

// Official 38 Indonesian provinces metadata keyed by ISO 3166-2:ID code
const PROVINCE_CATALOG = {
  'ID-AC': { name: 'Aceh', altNames: ['Nanggroe Aceh Darussalam'], islandGroup: 'Sumatra' },
  'ID-SU': { name: 'Sumatera Utara', altNames: ['North Sumatra'], islandGroup: 'Sumatra' },
  'ID-SB': { name: 'Sumatera Barat', altNames: ['West Sumatra'], islandGroup: 'Sumatra' },
  'ID-RI': { name: 'Riau', altNames: [], islandGroup: 'Sumatra' },
  'ID-KR': { name: 'Kepulauan Riau', altNames: ['Riau Islands'], islandGroup: 'Sumatra' },
  'ID-JA': { name: 'Jambi', altNames: [], islandGroup: 'Sumatra' },
  'ID-SS': { name: 'Sumatera Selatan', altNames: ['South Sumatra'], islandGroup: 'Sumatra' },
  'ID-BB': { name: 'Kepulauan Bangka Belitung', altNames: ['Bangka-Belitung Islands', 'Bangka Belitung'], islandGroup: 'Sumatra' },
  'ID-BE': { name: 'Bengkulu', altNames: [], islandGroup: 'Sumatra' },
  'ID-LA': { name: 'Lampung', altNames: [], islandGroup: 'Sumatra' },
  'ID-JK': { name: 'DKI Jakarta', altNames: ['Jakarta', 'Jakarta Special Capital Region'], islandGroup: 'Java' },
  'ID-BT': { name: 'Banten', altNames: [], islandGroup: 'Java' },
  'ID-JB': { name: 'Jawa Barat', altNames: ['West Java'], islandGroup: 'Java' },
  'ID-JT': { name: 'Jawa Tengah', altNames: ['Central Java'], islandGroup: 'Java' },
  'ID-YO': { name: 'DI Yogyakarta', altNames: ['Yogyakarta', 'Special Region of Yogyakarta'], islandGroup: 'Java' },
  'ID-JI': { name: 'Jawa Timur', altNames: ['East Java'], islandGroup: 'Java' },
  'ID-BA': { name: 'Bali', altNames: [], islandGroup: 'Bali & Nusa Tenggara' },
  'ID-NB': { name: 'Nusa Tenggara Barat', altNames: ['West Nusa Tenggara', 'NTB'], islandGroup: 'Bali & Nusa Tenggara' },
  'ID-NT': { name: 'Nusa Tenggara Timur', altNames: ['East Nusa Tenggara', 'NTT'], islandGroup: 'Bali & Nusa Tenggara' },
  'ID-KB': { name: 'Kalimantan Barat', altNames: ['West Kalimantan'], islandGroup: 'Kalimantan' },
  'ID-KT': { name: 'Kalimantan Tengah', altNames: ['Central Kalimantan'], islandGroup: 'Kalimantan' },
  'ID-KS': { name: 'Kalimantan Selatan', altNames: ['South Kalimantan'], islandGroup: 'Kalimantan' },
  'ID-KI': { name: 'Kalimantan Timur', altNames: ['East Kalimantan'], islandGroup: 'Kalimantan' },
  'ID-KU': { name: 'Kalimantan Utara', altNames: ['North Kalimantan'], islandGroup: 'Kalimantan' },
  'ID-SA': { name: 'Sulawesi Utara', altNames: ['North Sulawesi'], islandGroup: 'Sulawesi' },
  'ID-GO': { name: 'Gorontalo', altNames: [], islandGroup: 'Sulawesi' },
  'ID-ST': { name: 'Sulawesi Tengah', altNames: ['Central Sulawesi'], islandGroup: 'Sulawesi' },
  'ID-SR': { name: 'Sulawesi Barat', altNames: ['West Sulawesi'], islandGroup: 'Sulawesi' },
  'ID-SN': { name: 'Sulawesi Selatan', altNames: ['South Sulawesi'], islandGroup: 'Sulawesi' },
  'ID-SG': { name: 'Sulawesi Tenggara', altNames: ['Southeast Sulawesi'], islandGroup: 'Sulawesi' },
  'ID-MA': { name: 'Maluku', altNames: ['Moluccas'], islandGroup: 'Maluku' },
  'ID-MU': { name: 'Maluku Utara', altNames: ['North Maluku'], islandGroup: 'Maluku' },
  'ID-PA': { name: 'Papua', altNames: [], islandGroup: 'Papua' },
  'ID-PB': { name: 'Papua Barat', altNames: ['West Papua'], islandGroup: 'Papua' },
  'ID-PS': { name: 'Papua Selatan', altNames: ['South Papua'], islandGroup: 'Papua' },
  'ID-PT': { name: 'Papua Tengah', altNames: ['Central Papua'], islandGroup: 'Papua' },
  'ID-PE': { name: 'Papua Pegunungan', altNames: ['Highland Papua'], islandGroup: 'Papua' },
  'ID-PD': { name: 'Papua Barat Daya', altNames: ['Southwest Papua'], islandGroup: 'Papua' },
};

// Exact 2022–2026 Papua 6-province mapping by Kabupaten/Kota name
const PAPUA_KABUPATEN_TO_PROVINCE = {
  // Papua Selatan
  Asmat: 'ID-PS',
  'Boven Digoel': 'ID-PS',
  Mappi: 'ID-PS',
  Merauke: 'ID-PS',
  // Papua Tengah
  Deiyai: 'ID-PT',
  Dogiyai: 'ID-PT',
  'Intan Jaya': 'ID-PT',
  Mimika: 'ID-PT',
  Nabire: 'ID-PT',
  Paniai: 'ID-PT',
  Puncak: 'ID-PT',
  'Puncak Jaya': 'ID-PT',
  // Papua Pegunungan
  Jayawijaya: 'ID-PE',
  'Lanny Jaya': 'ID-PE',
  'Mamberamo Tengah': 'ID-PE',
  Nduga: 'ID-PE',
  'Pegunungan Bintang': 'ID-PE',
  Tolikara: 'ID-PE',
  Yahukimo: 'ID-PE',
  Yalimo: 'ID-PE',
  // Papua Barat Daya
  'Kota Sorong': 'ID-PD',
  Maybrat: 'ID-PD',
  'Raja Ampat': 'ID-PD',
  Sorong: 'ID-PD',
  'Sorong Selatan': 'ID-PD',
  Tambrauw: 'ID-PD',
  // Papua
  'Biak Numfor': 'ID-PA',
  Jayapura: 'ID-PA',
  Keerom: 'ID-PA',
  'Kepulauan Yapen': 'ID-PA',
  'Kota Jayapura': 'ID-PA',
  'Mamberamo Raya': 'ID-PA',
  Sarmi: 'ID-PA',
  Supiori: 'ID-PA',
  Waropen: 'ID-PA',
  // Papua Barat
  Fakfak: 'ID-PB',
  Kaimana: 'ID-PB',
  Manokwari: 'ID-PB',
  'Manokwari Selatan': 'ID-PB',
  'Pegunungan Arfak': 'ID-PB',
  'Teluk Bintuni': 'ID-PB',
  'Teluk Wondama': 'ID-PB',
};

function roundCoord(n) {
  return Math.round(n * 10000) / 10000;
}

function roundGeometry(geom) {
  if (geom.type === 'Polygon') {
    return {
      type: 'Polygon',
      coordinates: geom.coordinates.map((ring) => ring.map(([x, y]) => [roundCoord(x), roundCoord(y)])),
    };
  }
  if (geom.type === 'MultiPolygon') {
    return {
      type: 'MultiPolygon',
      coordinates: geom.coordinates.map((poly) =>
        poly.map((ring) => ring.map(([x, y]) => [roundCoord(x), roundCoord(y)])),
      ),
    };
  }
  return geom;
}

function ringArea(ring) {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return Math.abs(area / 2);
}

function ringCentroid(ring) {
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x0, y0] = ring[j];
    const [x1, y1] = ring[i];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  area *= 0.5;
  if (Math.abs(area) < 1e-10) {
    const avgX = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const avgY = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    return [roundCoord(avgX), roundCoord(avgY)];
  }
  return [roundCoord(cx / (6 * area)), roundCoord(cy / (6 * area))];
}

function computeBboxAndCenter(geom) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  let bestRing = null;
  let maxArea = -1;

  const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  for (const poly of polygons) {
    const outer = poly[0];
    if (!outer || outer.length === 0) continue;
    const a = ringArea(outer);
    if (a > maxArea) {
      maxArea = a;
      bestRing = outer;
    }
    for (const ring of poly) {
      for (const [x, y] of ring) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  const center = bestRing ? ringCentroid(bestRing) : [roundCoord((minX + maxX) / 2), roundCoord((minY + maxY) / 2)];
  const bbox = [roundCoord(minX), roundCoord(minY), roundCoord(maxX), roundCoord(maxY)];
  return { center, bbox };
}

function pointInRing(pt, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInGeometry(pt, geom) {
  const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  for (const poly of polygons) {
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
  return false;
}

function distSq(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

async function main() {
  console.log('Fetching geoBoundaries metadata for Indonesia (ADM1 & ADM2)...');
  const [adm1Meta, adm2Meta] = await Promise.all([
    fetchJson('https://www.geoboundaries.org/api/current/gbOpen/IDN/ADM1/'),
    fetchJson('https://www.geoboundaries.org/api/current/gbOpen/IDN/ADM2/'),
  ]);

  console.log('Downloading simplified GeoJSON boundaries...');
  const [adm1Raw, adm2Raw] = await Promise.all([
    fetchJson(adm1Meta.simplifiedGeometryGeoJSON),
    fetchJson(adm2Meta.simplifiedGeometryGeoJSON),
  ]);

  // Precompute ADM1 bboxes for fast spatial matching
  const adm1Indexed = adm1Raw.features.map((f) => {
    const { center, bbox } = computeBboxAndCenter(f.geometry);
    return {
      iso: f.properties.shapeISO,
      name: f.properties.shapeName,
      geometry: f.geometry,
      center,
      bbox,
    };
  });

  // Filter valid administrative ADM2 features (exclude lakes/forests)
  const validAdm2 = adm2Raw.features.filter((f) => {
    const name = (f.properties.shapeName || '').trim();
    if (!name || NON_ADMIN_NAMES.has(name)) return false;
    if (/^(danau|waduk|hutan)\b/i.test(name)) return false;
    return true;
  });

  console.log(`Filtered ADM2 features: ${validAdm2.length} (from ${adm2Raw.features.length})`);

  // Assign each ADM2 feature to its official 38-province ISO code
  const enrichedAdm2 = validAdm2.map((f) => {
    const name = f.properties.shapeName.trim();
    const { center, bbox } = computeBboxAndCenter(f.geometry);

    let provinceId = PAPUA_KABUPATEN_TO_PROVINCE[name];

    if (!provinceId) {
      // Spatial point-in-polygon against ADM1
      for (const p of adm1Indexed) {
        if (
          center[0] >= p.bbox[0] &&
          center[0] <= p.bbox[2] &&
          center[1] >= p.bbox[1] &&
          center[1] <= p.bbox[3] &&
          pointInGeometry(center, p.geometry)
        ) {
          provinceId = p.iso;
          break;
        }
      }
    }

    // Fallback: try first vertex of largest ring or nearest ADM1 centroid
    if (!provinceId) {
      const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      const samplePt = polygons[0]?.[0]?.[0] || center;
      for (const p of adm1Indexed) {
        if (pointInGeometry(samplePt, p.geometry)) {
          provinceId = p.iso;
          break;
        }
      }
    }

    if (!provinceId) {
      let bestIso = 'ID-JB';
      let bestDist = Infinity;
      for (const p of adm1Indexed) {
        const d = distSq(center, p.center);
        if (d < bestDist) {
          bestDist = d;
          bestIso = p.iso;
        }
      }
      provinceId = bestIso;
      console.warn(`Fallback nearest province for "${name}" -> ${provinceId}`);
    }

    const provMeta = PROVINCE_CATALOG[provinceId];
    const isKota = /^Kota\s+/i.test(name) || /^Kota Administrasi\s+/i.test(name);
    const cleanName = name.replace(/^Kota Administrasi\s+/i, 'Kota ');

    return {
      type: 'Feature',
      properties: {
        rawName: cleanName,
        adminType: isKota ? 'Kota' : 'Kabupaten',
        provinceId,
        provinceName: provMeta.name,
        islandGroup: provMeta.islandGroup,
        center,
        bbox,
      },
      geometry: f.geometry,
    };
  });

  // Sort deterministically by provinceId then name
  enrichedAdm2.sort((a, b) => {
    const pCmp = a.properties.provinceId.localeCompare(b.properties.provinceId);
    if (pCmp !== 0) return pCmp;
    return a.properties.rawName.localeCompare(b.properties.rawName);
  });

  // Build shared TopoJSON & simplify topologically (gap-free borders!)
  console.log('Building topology and applying Visvalingam simplification...');
  const rawCollection = {
    type: 'FeatureCollection',
    features: enrichedAdm2,
  };

  let topology = topojsonServer.topology({ kabupatens: rawCollection }, 1e5);
  topology = topojsonSimplify.presimplify(topology);
  // Keep visually crisp coastlines while targeting ~1.5-2.0 MB for 514 polygons
  const minWeight = topojsonSimplify.quantile(topology, 0.16);
  topology = topojsonSimplify.simplify(topology, minWeight);

  // 1) Extract simplified Kabupatens GeoJSON
  const simplifiedKabFc = topojsonClient.feature(topology, topology.objects.kabupatens);
  const kabupatenFeatures = [];
  const kabupatenIndex = [];

  simplifiedKabFc.features.forEach((f, idx) => {
    if (!f.geometry || (f.geometry.coordinates && f.geometry.coordinates.length === 0)) return;
    const geom = roundGeometry(f.geometry);
    const { center, bbox } = computeBboxAndCenter(geom);
    const numericId = 20001 + idx;
    const slug = `${f.properties.provinceId.toLowerCase()}-${slugify(f.properties.rawName)}`;
    const props = {
      id: slug,
      numericId,
      level: 2,
      name: f.properties.rawName,
      adminType: f.properties.adminType,
      provinceId: f.properties.provinceId,
      provinceName: f.properties.provinceName,
      islandGroup: f.properties.islandGroup,
      center,
      bbox,
    };

    kabupatenFeatures.push({
      type: 'Feature',
      id: numericId,
      properties: props,
      geometry: geom,
    });
    kabupatenIndex.push(props);
  });

  // 2) Dissolve 38 Provinces directly from simplified TopoJSON arcs (100% aligned borders!)
  const provinceGeometriesById = new Map();
  for (const geomObj of topology.objects.kabupatens.geometries) {
    const pid = geomObj.properties.provinceId;
    if (!provinceGeometriesById.has(pid)) provinceGeometriesById.set(pid, []);
    provinceGeometriesById.get(pid).push(geomObj);
  }

  const provinceFeatures = [];
  const provinceIndex = [];
  const sortedProvinceIds = Object.keys(PROVINCE_CATALOG).sort((a, b) =>
    PROVINCE_CATALOG[a].name.localeCompare(PROVINCE_CATALOG[b].name),
  );

  sortedProvinceIds.forEach((pid, idx) => {
    const memberGeoms = provinceGeometriesById.get(pid) || [];
    if (memberGeoms.length === 0) {
      console.warn(`Warning: Province ${pid} (${PROVINCE_CATALOG[pid].name}) has 0 member ADM2 polygons!`);
      return;
    }
    const mergedGeom = roundGeometry(topojsonClient.merge(topology, memberGeoms));
    const { center, bbox } = computeBboxAndCenter(mergedGeom);
    const numericId = 1001 + idx;
    const meta = PROVINCE_CATALOG[pid];

    const props = {
      id: pid,
      numericId,
      level: 1,
      name: meta.name,
      altNames: meta.altNames,
      adminType: 'Provinsi',
      islandGroup: meta.islandGroup,
      center,
      bbox,
    };

    provinceFeatures.push({
      type: 'Feature',
      id: numericId,
      properties: props,
      geometry: mergedGeom,
    });
    provinceIndex.push(props);
  });

  await fs.mkdir(OUT_DIR, { recursive: true });

  const provincesFc = { type: 'FeatureCollection', features: provinceFeatures };
  const kabupatensFc = { type: 'FeatureCollection', features: kabupatenFeatures };
  const adminIndex = {
    countryIso: 'id',
    generatedAt: new Date().toISOString(),
    source: 'geoBoundaries (BPS / WFP / OCHA ROAP) + 2022-2026 38-Province Reform',
    provinceCount: provinceIndex.length,
    kabupatenCount: kabupatenIndex.length,
    provinces: provinceIndex,
    kabupatens: kabupatenIndex,
  };

  const provJson = JSON.stringify(provincesFc);
  const kabJson = JSON.stringify(kabupatensFc);
  const idxJson = JSON.stringify(adminIndex, null, 2);

  await Promise.all([
    fs.writeFile(path.join(OUT_DIR, 'provinces.geojson'), provJson, 'utf8'),
    fs.writeFile(path.join(OUT_DIR, 'kabupatens.geojson'), kabJson, 'utf8'),
    fs.writeFile(path.join(OUT_DIR, 'adminIndex.json'), idxJson, 'utf8'),
  ]);

  console.log('Done! Generated Indonesia administrative datasets:');
  console.log(`  - provinces.geojson : ${provinceFeatures.length} provinces (${(provJson.length / 1024).toFixed(1)} KB)`);
  console.log(`  - kabupatens.geojson: ${kabupatenFeatures.length} kabupatens/kota (${(kabJson.length / 1024).toFixed(1)} KB)`);
  console.log(`  - adminIndex.json   : ${(idxJson.length / 1024).toFixed(1)} KB`);
}

main().catch((err) => {
  console.error('Failed to build Indonesia admin boundaries:', err);
  process.exit(1);
});
