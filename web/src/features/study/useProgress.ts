import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { studyApi, type Session, type HistoryEntry } from '../../api/study'
import { useAuth } from '../auth'

export function useDashboard() {
  const { user } = useAuth()
  const { timezone, dailyMinutes } = user!.preferences
  return useQuery({
    queryKey: ['progress', user!.id, 'dashboard', timezone, dailyMinutes],
    queryFn: studyApi.dashboard,
    refetchInterval: 60000,
    staleTime: 0,
  })
}

export function roomUrl(entry: HistoryEntry) {
  return '/lessons/' + entry.mode + '/' + entry.slug + (entry.latest ? '' : '?session=' + entry.sessionId)
}

export function useRefreshProgress() {
  const { user } = useAuth()
  const cache = useQueryClient()
  return () => void cache.invalidateQueries({ queryKey: ['progress', user!.id] })
}

export function usePlayback(initial: Session['playback']) {
  const [settings, set] = useState(initial)
  const [error, setError] = useState('')
  const queue = useRef(Promise.resolve())
  function update(next: Session['playback']) {
    set(next)
    // Rapid changes from keyboard or toolbar must reach the server in order.
    queue.current = queue.current.then(async () => {
      try {
        await studyApi.playback(next)
        setError('')
      } catch {
        setError('Cài đặt chỉ áp dụng cho lần học này. Chưa thể đồng bộ.')
      }
    })
  }
  return { settings, update, error }
}

// Capture actual playback, recording and short bursts of typing only in a visible room.
// One interval per tab even when typing and audio overlap. The API merges across devices.
export function useStudyClock(session: string, user: string, active: boolean) {
  const cache = useQueryClient()
  const [warning, warn] = useState(false)
  const typing = useRef<() => void>(() => {})
  useEffect(() => {
    let mounted = true
    let start = 0,
      lastInput = 0
    function send(end: number) {
      if (!start || end <= start) return
      const event = {
        eventId: crypto.randomUUID(),
        start: new Date(Math.max(start, end - 15000)).toISOString(),
        end: new Date(end).toISOString(),
      }
      start = 0
      const flush = () => studyApi.activity(session, event)
      void flush()
        .catch(() => flush())
        .then(
          () => {
            if (mounted) warn(false)
            void cache.invalidateQueries({ queryKey: ['progress', user] })
          },
          () => {
            if (mounted) warn(true)
          },
        )
    }
    function tick(stop = false) {
      const now = Date.now()
      const running = !stop && document.visibilityState === 'visible'
      if (start && (!running || now - start >= 10000 || (!active && now - lastInput > 3000))) {
        send(active ? now : Math.min(now, lastInput + 500))
        start = 0
      }
      if (running && active && !start) start = now
    }
    typing.current = () => {
      tick()
      if (document.visibilityState !== 'visible') return
      lastInput = Date.now()
      start ||= lastInput
    }
    const hide = () => tick(true)
    const change = () => tick()
    const timer = window.setInterval(change, 1000)
    document.addEventListener('visibilitychange', change)
    window.addEventListener('pagehide', hide)
    tick()
    return () => {
      mounted = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', change)
      window.removeEventListener('pagehide', hide)
      hide()
    }
  }, [active, session, user, cache])
  return { onInput: () => typing.current(), warning }
}
