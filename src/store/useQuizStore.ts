import { create } from 'zustand';
import type { QuizAttempt, QuizMode, QuizQuestion } from '../types/quiz';

export type QuizPhase = 'setup' | 'playing' | 'feedback' | 'summary';

interface QuizStoreState {
  phase: QuizPhase;
  mode: QuizMode;
  islandFilter: string;
  totalRounds: number;
  questions: QuizQuestion[];
  currentIndex: number;
  score: number;
  streak: number;
  bestStreak: number;
  attempts: QuizAttempt[];
  lastAttempt: QuizAttempt | null;
  showHint: boolean;

  startSession: (params: {
    mode: QuizMode;
    islandFilter: string;
    questions: QuizQuestion[];
  }) => void;
  submitAttempt: (attempt: QuizAttempt) => void;
  nextQuestion: () => void;
  revealHint: () => void;
  resetToSetup: () => void;
}

export const useQuizStore = create<QuizStoreState>((set) => ({
  phase: 'setup',
  mode: 'meta-guess',
  islandFilter: 'Alle Inseln',
  totalRounds: 8,
  questions: [],
  currentIndex: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  attempts: [],
  lastAttempt: null,
  showHint: false,

  startSession: ({ mode, islandFilter, questions }) =>
    set({
      phase: 'playing',
      mode,
      islandFilter,
      totalRounds: questions.length,
      questions,
      currentIndex: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      attempts: [],
      lastAttempt: null,
      showHint: false,
    }),

  submitAttempt: (attempt) =>
    set((s) => {
      const nextStreak = attempt.isCorrect ? s.streak + 1 : 0;
      return {
        phase: 'feedback',
        score: s.score + attempt.points,
        streak: nextStreak,
        bestStreak: Math.max(s.bestStreak, nextStreak),
        attempts: [...s.attempts, attempt],
        lastAttempt: attempt,
      };
    }),

  nextQuestion: () =>
    set((s) => {
      if (s.currentIndex + 1 >= s.questions.length) {
        return { phase: 'summary', showHint: false };
      }
      return {
        phase: 'playing',
        currentIndex: s.currentIndex + 1,
        lastAttempt: null,
        showHint: false,
      };
    }),

  revealHint: () => set({ showHint: true }),

  resetToSetup: () =>
    set({
      phase: 'setup',
      questions: [],
      currentIndex: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      attempts: [],
      lastAttempt: null,
      showHint: false,
    }),
}));
