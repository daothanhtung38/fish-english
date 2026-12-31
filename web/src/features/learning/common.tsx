import { useQuery } from '@tanstack/react-query'
import type { components } from '../../api/schema'
import { api } from '../../api/client'
import { useAuth } from '../auth'
import './learning.css'

export type Schema = components['schemas']
export type Edition = Schema['ReadingEdition']
export type Mark = Schema['ReadingBookmark']
export const cover = (name: string) =>
  name === 'p3' ? '/assets/microphone.jpg' : '/assets/professional/' + name + '.jpg'
export function useData<T>(path: string) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['learning', user?.id, path],
    queryFn: () => api<T>(path),
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
}
export function useLibrary() {
  return useData<Schema['ReadingLibrary']>('/reading-library')
}
export function link(e: Edition) {
  return (e.kind === 'STORY' ? '/stories/' : '/podcasts/') + e.slug + '?edition=' + e.id
}
export function latest(items: Edition[]) {
  const seen = new Set<string>()
  return items.filter((w) => {
    if (w.withdrawn || seen.has(w.slug)) return false
    seen.add(w.slug)
    return true
  })
}
export function Waiting({ error }: { error: Error | null }) {
  return (
    <div className="learn">
      {error ? (
        <p role="alert">
          {error.message} <button onClick={() => location.reload()}>Tải lại</button>
        </p>
      ) : (
        <p role="status">Đang tải nội dung…</p>
      )}
    </div>
  )
}
