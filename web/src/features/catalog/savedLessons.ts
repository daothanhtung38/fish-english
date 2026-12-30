import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useAuth } from '../auth'

const eventName = 'study:saved-lessons'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function subscribe(update: () => void) {
  window.addEventListener('storage', update)
  window.addEventListener(eventName, update)
  return () => {
    window.removeEventListener('storage', update)
    window.removeEventListener(eventName, update)
  }
}

function read(key: string) {
  try {
    return window.localStorage.getItem(key) || '[]'
  } catch {
    return '[]'
  }
}

function parse(raw: string): string[] {
  try {
    const values: unknown = JSON.parse(raw)
    return Array.isArray(values)
      ? [...new Set(values.filter((v): v is string => typeof v === 'string' && uuid.test(v)))].slice(0, 50)
      : []
  } catch {
    return []
  }
}

/** Device-local lesson bookmarks, separated by the signed-in account. */
export function useSavedLessons() {
  const { user } = useAuth()
  const key = 'study:saved-lessons:' + (user?.id || 'guest')
  const getSnapshot = useCallback(() => read(key), [key])
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => '[]')
  const ids = useMemo(() => parse(raw), [raw])

  function toggle(id: string): string | null {
    const current = parse(read(key))
    if (!current.includes(id) && current.length >= 50)
      return 'Bạn có thể lưu tối đa 50 bài trên thiết bị này.'
    const next = current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    try {
      window.localStorage.setItem(key, JSON.stringify(next))
      window.dispatchEvent(new Event(eventName))
      return null
    } catch {
      return 'Trình duyệt chưa cho phép lưu bài trên thiết bị này.'
    }
  }
  return { ids, toggle }
}
