import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth'
import { vocabulary, type LocationInLesson } from '../../api/vocabulary'

export function useWords<T>(key: string[], fn: () => Promise<T>, enabled = true) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['vocabulary', user!.id, ...key],
    queryFn: fn,
    enabled,
    refetchInterval: ['queue', 'notebook', 'deck', 'decks'].includes(key[0]) ? 60000 : false,
  })
}

export const useNotebook = () => useWords(['notebook'], vocabulary.notebook)
export const useDecks = () => useWords(['decks'], vocabulary.decks)
export const useDeck = (slug: string) => useWords(['deck', slug], () => vocabulary.deck(slug))

export function useWordRefresh() {
  const { user } = useAuth()
  const cache = useQueryClient()
  return () =>
    Promise.all(
      ['vocabulary', 'progress'].map((scope) => cache.invalidateQueries({ queryKey: [scope, user!.id] })),
    )
}

export function useSaveWordMutation() {
  const refresh = useWordRefresh()
  return useMutation({
    mutationFn: ({ senseId, place }: { senseId: string; place?: LocationInLesson }) =>
      vocabulary.save(senseId, place),
    onSuccess: async () => {
      await refresh()
    },
  })
}

export function dateLabel(at: string, zone: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: zone,
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(at))
}
