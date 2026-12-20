import type { ClueCategory, ClueImportance } from './clue';

export type BasemapType = 'standard' | 'satellite';

export type SemanticZoomTier = 'world' | 'country' | 'region' | 'local';

export interface FlyToRequest {
  center?: [number, number];
  zoom?: number;
  bbox?: [number, number, number, number];
  pitch?: number;
  bearing?: number;
  duration?: number;
  nonce: number;
}

export interface HoveredFeatureInfo {
  kind: 'country' | 'province' | 'kabupaten' | 'clue';
  id: string;
  title: string;
  subtitle?: string;
  category?: ClueCategory;
  importance?: ClueImportance;
  status?: 'active' | 'planned';
  x: number;
  y: number;
}

export interface TileHealthStatus {
  svCoverage: 'idle' | 'ok' | 'error';
  svLastError?: string;
}
