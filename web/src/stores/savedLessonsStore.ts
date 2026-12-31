import { create } from 'zustand'

const keyPrefix = 'study:saved-lessons:'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const emptyIds: string[] = []

function storageKey(accountId: string) {
  return keyPrefix + accountId
}

function parseIds(raw: string | null): string[] {
  if (!raw) return []
  try {
    const values: unknown = JSON.parse(raw)
    return Array.isArray(values)
      ? [...new Set(values.filter((v): v is string => typeof v === 'string' && uuid.test(v)))].slice(0, 50)
      : []
  } catch {
    return []
  }
}

function readIds(accountId: string): string[] {
  try {
    return parseIds(window.localStorage.getItem(storageKey(accountId)))
  } catch {
    return []
  }
}

type SavedLessonsState = {
  byAccount: Record<string, string[]>
  syncAccount: (accountId: string) => void
  toggleLesson: (accountId: string, lessonId: string) => string | null
  reset: () => void
}

export const useSavedLessonsStore = create<SavedLessonsState>()((set) => ({
  byAccount: {},
  syncAccount: (accountId) => {
    const next = readIds(accountId)
    set((state) => ({
      byAccount: {
        ...state.byAccount,
        [accountId]: next,
      },
    }))
  },
  toggleLesson: (accountId, lessonId) => {
    const current = readIds(accountId)
    if (!current.includes(lessonId) && current.length >= 50) {
      return 'Bạn có thể lưu tối đa 50 bài trên thiết bị này.'
    }
    const next = current.includes(lessonId)
      ? current.filter((value) => value !== lessonId)
      : [...current, lessonId]
    try {
      window.localStorage.setItem(storageKey(accountId), JSON.stringify(next))
    } catch {
      return 'Trình duyệt chưa cho phép lưu bài trên thiết bị này.'
    }
    set((state) => ({
      byAccount: {
        ...state.byAccount,
        [accountId]: next,
      },
    }))
    return null
  },
  reset: () => set({ byAccount: {} }),
}))

export { emptyIds }

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (!event.key || !event.key.startsWith(keyPrefix)) return
    const accountId = event.key.slice(keyPrefix.length)
    useSavedLessonsStore.getState().syncAccount(accountId)
  })
}
