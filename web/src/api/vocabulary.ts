import { api } from './client'
import type { components } from './schema'
type Schema = components['schemas']
export type Sense = Schema['WordSense']
export type Card = Schema['ReviewCard']
export type Deck = Schema['WordDeck']
export type Rating = Schema['ReviewRate']['rating']
export type Manual = Schema['ManualWord']
export type LocationInLesson = { segmentId: string; tokenIndex: number }
const post = <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body: JSON.stringify(body) })
const deckPath = (slug: string) => '/decks/' + encodeURIComponent(slug)
export const vocabulary = {
  lookup: (q: string, contextId?: string) =>
    api<Sense[]>(
      '/dictionary?' + new URLSearchParams({ q, locale: 'vi', ...(contextId ? { contextId } : {}) }),
    ),
  notebook: () => api<Card[]>('/saved-items'),
  save: (senseId: string, place?: LocationInLesson) =>
    post<Card>('/saved-items', { senseId, ...place } satisfies Schema['SaveSense']),
  manual: (input: Manual) => post<Card>('/saved-items/manual', input),
  async decks() {
    const items: Deck[] = []
    let cursor: number | null = 0
    while (cursor !== null) {
      const page: Schema['DeckPage'] = await api('/decks?limit=100&cursor=' + cursor)
      items.push(...page.items)
      cursor = page.nextCursor
    }
    return items
  },
  deck: (slug: string) => api<Schema['DeckDetail']>(deckPath(slug)),
  create: (input: Schema['CreateDeck']) => post<Schema['DeckDetail']>('/decks', input),
  enroll: (slug: string) => post<Schema['DeckDetail']>(deckPath(slug) + '/save'),
  queue: () => api<Schema['ReviewQueue']>('/reviews/due?kind=VOCABULARY&limit=20'),
  rate: (id: string, input: Schema['ReviewRate']) =>
    post<Schema['ReviewReceipt']>('/reviews/' + id + '/rate', input),
}
