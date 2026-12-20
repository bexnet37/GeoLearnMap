export type IslandGroup =
  | 'Sumatra'
  | 'Java'
  | 'Kalimantan'
  | 'Sulawesi'
  | 'Bali & Nusa Tenggara'
  | 'Maluku'
  | 'Papua';

export interface AdminFeatureProperties {
  id: string;
  numericId: number;
  level: 1 | 2;
  name: string;
  altNames?: string[];
  adminType: 'Provinsi' | 'Kabupaten' | 'Kota';
  provinceId?: string;
  provinceName?: string;
  islandGroup: IslandGroup | string;
  center: [number, number];
  bbox: [number, number, number, number];
}

export interface AdminIndex {
  countryIso: string;
  generatedAt: string;
  source: string;
  provinceCount: number;
  kabupatenCount: number;
  provinces: AdminFeatureProperties[];
  kabupatens: AdminFeatureProperties[];
}
