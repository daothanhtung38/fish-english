import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'

export type ReaderPreference = {
  translate: boolean
  silent: boolean
}

type UiState = {
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  morePracticeOpen: boolean
  readerPrefs: Record<string, ReaderPreference>
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void
  setMobileNavOpen: (open: boolean) => void
  toggleMobileNav: () => void
  setMorePracticeOpen: (open: boolean) => void
  toggleMorePractice: () => void
  setReaderPref: (userId: string, patch: Partial<ReaderPreference>) => void
}

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value)
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name)
    } catch {
      // Ignore storage errors.
    }
  },
}

export const defaultReaderPreference: ReaderPreference = {
  translate: true,
  silent: false,
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileNavOpen: false,
      morePracticeOpen: false,
      readerPrefs: {},
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      toggleMobileNav: () => set((state) => ({ mobileNavOpen: !state.mobileNavOpen })),
      setMorePracticeOpen: (morePracticeOpen) => set({ morePracticeOpen }),
      toggleMorePractice: () => set((state) => ({ morePracticeOpen: !state.morePracticeOpen })),
      setReaderPref: (userId, patch) =>
        set((state) => ({
          readerPrefs: {
            ...state.readerPrefs,
            [userId]: {
              ...(state.readerPrefs[userId] ?? defaultReaderPreference),
              ...patch,
            },
          },
        })),
    }),
    {
      name: 'luma:ui',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        readerPrefs: state.readerPrefs,
      }),
    },
  ),
)
