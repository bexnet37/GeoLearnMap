#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const VALID_CATEGORIES = new Set([
  'bollards',
  'vegetation',
  'architecture',
  'poles',
  'roads',
  'signs',
  'language',
  'coverage',
]);

const VALID_IMPORTANCE = new Set(['must-know', 'pro', 'niche']);

async function readJson(relPath) {
  const raw = await fs.readFile(path.join(ROOT, relPath), 'utf8');
  return JSON.parse(raw);
}

async function main() {
  const errors = [];

  const world = await readJson('src/data/worldCountries.json');
  if (!Array.isArray(world) || world.length < 10) {
    errors.push('worldCountries.json must contain a list of GeoGuessr countries.');
  }
  const activeCountries = world.filter((c) => c.status === 'active');
  if (activeCountries.length === 0) {
    errors.push('At least one active country must be configured.');
  }

  for (const country of activeCountries) {
    const dir = `src/data/countries/${country.iso2}`;
    const [meta, clues, adminIndex, provinces, kabupatens] = await Promise.all([
      readJson(`${dir}/meta.json`),
      readJson(`${dir}/clues.json`),
      readJson(`${dir}/adminIndex.json`),
      readJson(`${dir}/provinces.geojson`),
      readJson(`${dir}/kabupatens.geojson`),
    ]);

    if (meta.iso2 !== country.iso2) {
      errors.push(`${dir}/meta.json iso2 mismatch: ${meta.iso2} !== ${country.iso2}`);
    }

    const provinceIds = new Set(adminIndex.provinces.map((p) => p.id));
    const kabupatenIds = new Set(adminIndex.kabupatens.map((k) => k.id));
    if (provinces.features.length !== adminIndex.provinces.length) {
      errors.push(`${dir}: provinces.geojson count (${provinces.features.length}) !== adminIndex (${adminIndex.provinces.length})`);
    }
    if (kabupatens.features.length !== adminIndex.kabupatens.length) {
      errors.push(`${dir}: kabupatens.geojson count (${kabupatens.features.length}) !== adminIndex (${adminIndex.kabupatens.length})`);
    }

    const seenIds = new Set();
    for (const clue of clues) {
      if (!clue.id || seenIds.has(clue.id)) {
        errors.push(`${dir}/clues.json duplicate or missing id: ${clue.id}`);
      }
      seenIds.add(clue.id);
      if (!clue.shortLabel) {
        errors.push(`Missing shortLabel on clue ${clue.id}`);
      }
      if (!['local', 'regional', 'national'].includes(clue.scope)) {
        errors.push(`Invalid scope "${clue.scope}" on clue ${clue.id}`);
      }
      if (!VALID_CATEGORIES.has(clue.category)) {
        errors.push(`Invalid category "${clue.category}" on clue ${clue.id}`);
      }
      if (!VALID_IMPORTANCE.has(clue.importance)) {
        errors.push(`Invalid importance "${clue.importance}" on clue ${clue.id}`);
      }
      if (!clue.geometry || !['Point', 'Polygon', 'MultiPolygon'].includes(clue.geometry.type)) {
        errors.push(`Invalid geometry on clue ${clue.id}`);
      }
      if (!Array.isArray(clue.focusPoint) || clue.focusPoint.length !== 2) {
        errors.push(`Invalid focusPoint on clue ${clue.id}`);
      }
      for (const pid of clue.provinceIds || []) {
        if (!provinceIds.has(pid)) {
          errors.push(`Unknown provinceId "${pid}" referenced by clue ${clue.id}`);
        }
      }
      for (const kid of clue.kabupatenIds || []) {
        if (!kabupatenIds.has(kid)) {
          errors.push(`Unknown kabupatenId "${kid}" referenced by clue ${clue.id}`);
        }
      }
    }

    console.log(
      `Validated ${country.iso2.toUpperCase()}: ${clues.length} clues, ${provinces.features.length} provinces, ${kabupatens.features.length} kabupatens.`,
    );
  }

  if (errors.length > 0) {
    console.error('Data validation failed:');
    for (const e of errors) console.error('  -', e);
    process.exit(1);
  }
  console.log('All GeoMeta Atlas datasets passed validation!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
