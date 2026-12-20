import { create } from 'zustand';
import type { Clue, ClueImage } from '../types/clue';

export type AppMode = 'explore' | 'quiz';

export interface LightboxPayload {
  image: ClueImage;
  images?: ClueImage[];
  initialIndex?: number;
  title: string;
  regionLabel: string;
}

export type CountryGuideAnchor =
  | 'overview'
  | 'must-know'
  | 'pro'
  | 'niche'
  | 'admin'
  | 'links';

interface UiStoreState {
  appMode: AppMode;
  countryDrawerOpen: boolean;
  countryDrawerTab: 'overview' | 'plates' | 'provinces' | 'kabupatens';
  countryGuideOpen: boolean;
  countryGuideAnchor: CountryGuideAnchor;
  spotCheckOpen: boolean;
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
  setCountryGuideOpen: (open: boolean) => void;
  openCountryGuideAt: (anchor?: CountryGuideAnchor) => void;
  setSpotCheckOpen: (open: boolean) => void;
  toggleFilterDock: () => void;
  setSearchModalOpen: (open: boolean) => void;
  setTileSettingsOpen: (open: boolean) => void;
  setCompareModalOpen: (open: boolean) => void;
  setCompareSlot: (slotIndex: 0 | 1, clueId: string | null) => void;
  openCompareWithClue: (clueId: string, allClues: Clue[]) => void;
  openLightbox: (payload: LightboxPayload | null) => void;
  showToast: (msg: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiStoreState>((set) => ({
  appMode: 'explore',
  countryDrawerOpen: false,
  countryDrawerTab: 'overview',
  countryGuideOpen: false,
  countryGuideAnchor: 'overview',
  spotCheckOpen: false,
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
  setCountryGuideOpen: (open) => set({ countryGuideOpen: open }),
  openCountryGuideAt: (anchor = 'overview') =>
    set({
      countryGuideOpen: true,
      countryGuideAnchor: anchor,
      countryDrawerOpen: false,
      spotCheckOpen: false,
    }),
  setSpotCheckOpen: (open) => set({ spotCheckOpen: open }),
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

  openCompareWithClue: (clueId, allClues) =>
    set(() => {
      const source = allClues.find((c) => c.id === clueId);
      // Automatically pair with a tactical partner from the SAME category!
      const sameCategoryPartner = source
        ? allClues.find((c) => c.category === source.category && c.id !== source.id)
        : undefined;
      const fallbackPartner = allClues.find((c) => c.id !== clueId);
      return {
        compareSlots: [clueId, sameCategoryPartner?.id || fallbackPartner?.id || null],
        compareModalOpen: true,
      };
    }),

  openLightbox: (payload) => set({ lightbox: payload }),

  showToast: (msg) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = setTimeout(() => {
      set({ toastMessage: null });
    }, 3400);
  },
}));
