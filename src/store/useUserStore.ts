import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { QuizHighscoreEntry } from '../types/quiz';

interface UserStoreState {
  favoriteClueIds: string[];
  masteredClueIds: string[];
  notesByClueId: Record<string, string>;
  quizHighscores: QuizHighscoreEntry[];
  totalQuizRoundsPlayed: number;
  totalQuizCorrect: number;
  bestStreakOverall: number;

  toggleFavorite: (clueId: string) => void;
  toggleMastered: (clueId: string) => void;
  setClueNote: (clueId: string, note: string) => void;
  recordQuizResult: (entry: QuizHighscoreEntry) => void;
}

export const useUserStore = create<UserStoreState>()(
  persist(
    (set) => ({
      favoriteClueIds: [],
      masteredClueIds: [],
      notesByClueId: {},
      quizHighscores: [],
      totalQuizRoundsPlayed: 0,
      totalQuizCorrect: 0,
      bestStreakOverall: 0,

      toggleFavorite: (clueId) =>
        set((s) => ({
          favoriteClueIds: s.favoriteClueIds.includes(clueId)
            ? s.favoriteClueIds.filter((id) => id !== clueId)
            : [...s.favoriteClueIds, clueId],
        })),

      toggleMastered: (clueId) =>
        set((s) => ({
          masteredClueIds: s.masteredClueIds.includes(clueId)
            ? s.masteredClueIds.filter((id) => id !== clueId)
            : [...s.masteredClueIds, clueId],
        })),

      setClueNote: (clueId, note) =>
        set((s) => {
          const next = { ...s.notesByClueId };
          if (note.trim() === '') {
            delete next[clueId];
          } else {
            next[clueId] = note;
          }
          return { notesByClueId: next };
        }),

      recordQuizResult: (entry) =>
        set((s) => ({
          quizHighscores: [entry, ...s.quizHighscores]
            .sort((a, b) => b.score - a.score)
            .slice(0, 20),
          totalQuizRoundsPlayed: s.totalQuizRoundsPlayed + entry.totalRounds,
          totalQuizCorrect: s.totalQuizCorrect + entry.correctCount,
          bestStreakOverall: Math.max(s.bestStreakOverall, entry.bestStreak),
        })),
    }),
    {
      name: 'geometa-atlas-user-v1',
    },
  ),
);
