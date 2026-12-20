export type QuizMode = 'meta-guess' | 'province-drill' | 'kabupaten-drill';

export interface QuizQuestion {
  id: string;
  mode: QuizMode;
  targetId: string;
  promptTitle: string;
  promptSubtitle?: string;
  clueId?: string;
  adminLevel?: 1 | 2;
  targetCenter: [number, number];
  targetBbox?: [number, number, number, number];
  targetProvinceIds?: string[];
  targetKabupatenIds?: string[];
  explanation: string;
  islandGroup?: string;
}

export interface QuizAttempt {
  questionId: string;
  promptTitle: string;
  clickedLngLat: [number, number];
  clickedFeatureId?: string;
  clickedFeatureName?: string;
  isCorrect: boolean;
  distanceKm: number;
  points: number;
}

export interface QuizHighscoreEntry {
  mode: QuizMode;
  islandFilter: string;
  score: number;
  maxScore: number;
  correctCount: number;
  totalRounds: number;
  bestStreak: number;
  date: string;
}
