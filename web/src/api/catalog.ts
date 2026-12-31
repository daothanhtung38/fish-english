import { api } from './client'
import type { components } from './schema'

export type Taxon = components['schemas']['CatalogTaxon']
export type Media = components['schemas']['CatalogMedia']
export type Segment = components['schemas']['CatalogSegmentInput']
export type Draft = components['schemas']['CatalogDraft']
export type LessonCardData = components['schemas']['CatalogCard']
export type CatalogPage = components['schemas']['CatalogPage']
export type LessonDetailData = components['schemas']['CatalogDetail']
export type EditorRow = components['schemas']['CatalogEditorRow']
export type EditorDetail = components['schemas']['CatalogEditorDetail']

export const catalogApi = {
  topics: () => api<Taxon[]>('/topics'),
  tags: () => api<Taxon[]>('/tags'),
  lessons: (params: URLSearchParams, signal?: AbortSignal) =>
    api<CatalogPage>('/lessons', { params, signal }),
  detail: (slug: string) => api<LessonDetailData>('/lessons/' + encodeURIComponent(slug)),
  editorLessons: () => api<EditorRow[]>('/editor/lessons'),
  revision: (id: string) => api<EditorDetail>('/editor/revisions/' + id),
  create: (draft: Draft) => api<EditorDetail>('/editor/lessons', { method: 'POST', data: draft }),
  save: (id: string, draft: Draft) =>
    api<EditorDetail>('/editor/revisions/' + id, { method: 'PUT', data: draft }),
  publish: (id: string, version: number) =>
    api<EditorDetail>('/editor/revisions/' + id + '/publish', {
      method: 'POST',
      data: { version },
    }),
  newRevision: (id: string, baseRevisionId: string) =>
    api<EditorDetail>('/editor/lessons/' + id + '/revisions', {
      method: 'POST',
      data: { baseRevisionId },
    }),
  archive: (id: string, version: number, restore = false) =>
    api<void>('/editor/lessons/' + id + (restore ? '/restore' : '/archive'), {
      method: 'POST',
      data: { version },
    }),
  taxon: (kind: 'topics' | 'tags', data: { slug: string; title: string; description: string }) =>
    api<Taxon>('/editor/' + kind, { method: 'POST', data }),
}

export function duration(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return (
    Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0') +
    ':' +
    (seconds % 60).toString().padStart(2, '0')
  )
}
