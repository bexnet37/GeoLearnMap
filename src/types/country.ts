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
  licensePlateSystem: {
    format: string;
    colorNote: string;
    prefixes: LicensePlatePrefix[];
  };
  generalTips: string[];
}
