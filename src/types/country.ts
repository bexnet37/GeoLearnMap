export interface WorldCountryEntry {
  iso2: string;
  iso3: string;
  name: string;
  nameDe: string;
  status: 'active' | 'planned';
  continent: string;
  center: [number, number];
  defaultZoom: number;
  teaser: string;
}

export interface LicensePlatePrefix {
  code: string;
  region: string;
  islandGroup: string;
  provinceIds?: string[];
  notes?: string;
}

export interface CountryCoverageNote {
  title: string;
  badge?: string;
  detail: string;
}

export interface PostalCodeZone {
  prefix: string;
  region: string;
  islandGroup: string;
}

export interface CardinalDirectionEntry {
  indonesian: string;
  german: string;
  english: string;
  note?: string;
}

export interface CountryResourceLink {
  label: string;
  category: 'guide' | 'doc' | 'video' | 'quiz' | 'map' | 'community';
  url: string;
  note?: string;
}

export interface CountryMeta {
  schemaVersion: 1;
  iso2: string;
  iso3: string;
  name: string;
  nameDe: string;
  nativeName: string;
  capital: string;
  population: string;
  areaKm2: number;
  drivingSide: 'left' | 'right';
  currency: {
    code: string;
    name: string;
    symbol: string;
  };
  callingCode: string;
  tld: string;
  languages: string[];
  scripts: string[];
  bounds: [[number, number], [number, number]];
  defaultCenter: [number, number];
  defaultZoom: number;
  adminLevels: {
    level1Singular: string;
    level1Plural: string;
    level2Singular: string;
    level2Plural: string;
  };
  googleCarMeta: string[];
  coverageGenerations?: CountryCoverageNote[];
  postalCodeZones?: PostalCodeZone[];
  cardinalDirections?: CardinalDirectionEntry[];
  resourceLinks?: CountryResourceLink[];
  licensePlateSystem: {
    format: string;
    colorNote: string;
    prefixes: LicensePlatePrefix[];
  };
  generalTips: string[];
}
