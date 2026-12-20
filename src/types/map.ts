export type BasemapType = 'standard' | 'satellite';

export type SemanticZoomTier = 'world' | 'country' | 'region' | 'local';

export type SvCoverageMode = 'official' | 'all';

export interface FlyToRequest {
  center?: [number, number];
  zoom?: number;
  bbox?: [number, number, number, number];
  pitch?: number;
  bearing?: number;
  duration?: number;
  nonce: number;
}

export interface TileHealthStatus {
  svCoverage: 'idle' | 'ok' | 'error';
  svLastError?: string;
}

export interface MapContextMenuState {
  x: number;
  y: number;
  lngLat: [number, number];
}
