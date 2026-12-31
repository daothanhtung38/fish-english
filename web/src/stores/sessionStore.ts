import { create } from 'zustand'

type SessionState = {
  expired: boolean
  online: boolean
  markExpired: () => void
  clearExpired: () => void
  setOnline: (online: boolean) => void
}

export const useSessionStore = create<SessionState>()((set) => ({
  expired: false,
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  markExpired: () => set({ expired: true }),
  clearExpired: () => set({ expired: false }),
  setOnline: (online) => set({ online }),
}))
