import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { components } from '../../api/schema'
import { useAuth } from '../auth'

type Schema = components['schemas']
export type Paper = Schema['ExamPaper']
export type SetInfo = Schema['ExamSet']
export type Run = Schema['ExamRun']
export type Answer = Schema['ExamAnswer']
export type Question = Schema['ExamQuestion']
export type Edition = Schema['ExamEdition']
export type Result = Schema['ExamResult']
export type History = Schema['ExamHistory']
export const label = (skill: string) => (skill === 'LISTENING' ? 'Listening' : 'Reading')
export const letter = (i: number) => String.fromCharCode(65 + i)
export const modeName = (name: string) => (name === 'MOCK' ? 'Thi thử' : 'Luyện tập')
export const clock = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export const resultUrl = (id: string, review = false) =>
  '/exams/results' + (review ? '/review' : '') + '?run=' + id
export const roomUrl = (id: string, skill = 'LISTENING') =>
  '/exam/' + label(skill).toLowerCase() + '?run=' + id
export function useExamData<T>(path: string) {
  const user = useAuth().user
  return useQuery({
    queryKey: ['exams', user?.id, path],
    queryFn: ({ signal }) => api<T>(path, { signal }),
    refetchOnWindowFocus: false,
    enabled: !!path,
  })
}
export function totals(parts: Paper['parts']) {
  return parts.reduce((acc, p) => ({ count: acc.count + p.count, seconds: acc.seconds + p.durationSec }), {
    count: 0,
    seconds: 0,
  })
}
export function ExamState({ error, retry }: { error: Error | null; retry: () => unknown }) {
  return (
    <section className="ex-state" role="status">
      {error ? (
        <>
          <p>{error.message}</p>
          <button className="ex-btn" onClick={() => retry()}>
            Thử lại
          </button>
        </>
      ) : (
        'Đang tải đề thi…'
      )}
    </section>
  )
}
