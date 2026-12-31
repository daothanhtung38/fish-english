import { useCallback, useEffect, useRef, useState } from 'react'
import type { Schema, Mark } from './common'
import { api, ApiError } from '../../api/client'

// Only one PUT in flight per open reader. While it runs, retain just the newest position.
export function useBookmark({ work, paragraphs }: Schema['ReadingDetail'], ms: number, playing: boolean) {
  const version = useRef(work.bookmark?.version ?? 0),
    pending = useRef<Mark | null>(null),
    writing = useRef(false)
  const saved = useRef(work.bookmark?.positionMs ?? -1),
    now = useRef(ms),
    conflict = useRef(false)
  const [status, setStatus] = useState(work.bookmark ? 'Đã lưu vị trí' : '')
  const flush = useCallback(async () => {
    if (conflict.current) return
    const positionMs = Math.min(work.durationMs, Math.max(0, Math.round(now.current)))
    const p =
      paragraphs.find((p) => p.startMs <= positionMs && p.endMs > positionMs) ??
      paragraphs[paragraphs.length - 1]
    pending.current = { paragraphId: p.id, positionMs, version: version.current }
    if (writing.current) return
    writing.current = true
    try {
      while (pending.current) {
        const mark: Mark = pending.current
        pending.current = null
        if (mark.positionMs === saved.current) continue
        const result: Mark = await api<Mark>('/bookmarks/' + work.id, {
          method: 'PUT',
          keepalive: true,
          body: JSON.stringify({ ...mark, version: version.current }),
        })
        version.current = result.version
        saved.current = result.positionMs
        setStatus('Đã lưu vị trí')
      }
    } catch (e) {
      conflict.current = e instanceof ApiError && e.status === 409
      setStatus(
        conflict.current
          ? 'Vị trí đã thay đổi trên thiết bị khác. Hãy tải lại.'
          : 'Chưa lưu được vị trí. Hãy thử lại.',
      )
    } finally {
      writing.current = false
    }
  }, [work, paragraphs])
  useEffect(() => {
    now.current = ms
    if (!playing || Math.abs(ms - saved.current) >= 3000) void flush()
  }, [ms, playing, flush])
  useEffect(() => {
    const save = () => void flush()
    const hide = () => {
      if (document.hidden) save()
    }
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', hide)
    return () => {
      save()
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [flush])
  return { status, flush }
}
