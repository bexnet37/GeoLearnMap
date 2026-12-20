import { create } from 'zustand';
import type { ClueImage } from '../types/clue';

export type AppMode = 'explore' | 'quiz';

export interface LightboxPayload {
  image: ClueImage;
  title: string;
  regionLabel: string;
}

interface UiStoreState {
  appMode: AppMode;
  countryDrawerOpen: boolean;
  countryDrawerTab: 'overview' | 'plates' | 'provinces' | 'kabupatens';
  filterDockCollapsed: boolean;
  searchModalOpen: boolean;
  tileSettingsOpen: boolean;
  compareModalOpen: boolean;
  compareSlots: [string | null, string | null];
  lightbox: LightboxPayload | null;
  toastMessage: string | null;

  setAppMode: (mode: AppMode) => void;
  setCountryDrawerOpen: (open: boolean) => void;
  openCountryDrawerTab: (tab: 'overview' | 'plates' | 'provinces' | 'kabupatens') => void;
  toggleFilterDock: () => void;
  setSearchModalOpen: (open: boolean) => void;
  setTileSettingsOpen: (open: boolean) => void;
  setCompareModalOpen: (open: boolean) => void;
  setCompareSlot: (slotIndex: 0 | 1, clueId: string | null) => void;
  addToCompare: (clueId: string) => void;
  openLightbox: (payload: LightboxPayload | null) => void;
  showToast: (msg: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiStoreState>((set) => ({
  appMode: 'explore',
  countryDrawerOpen: false,
  countryDrawerTab: 'overview',
  filterDockCollapsed: false,
  searchModalOpen: false,
  tileSettingsOpen: false,
  compareModalOpen: false,
  compareSlots: ['id-minangkabau-roofs', 'id-toraja-tongkonan'],
  lightbox: null,
  toastMessage: null,

  setAppMode: (mode) => set({ appMode: mode }),
  setCountryDrawerOpen: (open) => set({ countryDrawerOpen: open }),
  openCountryDrawerTab: (tab) => set({ countryDrawerOpen: true, countryDrawerTab: tab }),
  toggleFilterDock: () => set((s) => ({ filterDockCollapsed: !s.filterDockCollapsed })),
  setSearchModalOpen: (open) => set({ searchModalOpen: open }),
  setTileSettingsOpen: (open) => set({ tileSettingsOpen: open }),
  setCompareModalOpen: (open) => set({ compareModalOpen: open }),

  setCompareSlot: (slotIndex, clueId) =>
    set((s) => {
      const next: [string | null, string | null] = [...s.compareSlots];
      next[slotIndex] = clueId;
      return { compareSlots: next };
    }),

  addToCompare: (clueId) =>
    set((s) => {
      const [a, b] = s.compareSlots;
      if (a === clueId || b === clueId) {
        return { compareModalOpen: true };
      }
      if (!a) return { compareSlots: [clueId, b], compareModalOpen: true };
      if (!b) return { compareSlots: [a, clueId], compareModalOpen: true };
      return { compareSlots: [a, clueId], compareModalOpen: true };
    }),

  openLightbox: (payload) => set({ lightbox: payload }),

  showToast: (msg) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = setTimeout(() => {
      set({ toastMessage: null });
    }, 3200);
  },
}));
