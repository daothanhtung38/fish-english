import { api } from './client'
import type { components } from './schema'
type Schema = components['schemas']
export type Session = Schema['StudySession']
export type Cue = Schema['StudyCue']
export type Result = Schema['StudyResult']
export type Submission = Schema['StudySubmit']
export type Hint = Schema['StudyHint']
export type Note = Schema['StudyNote']
export type Lesson = Schema['StudyLesson']
export type HistoryEntry = Schema['HistoryEntry']
export type DashboardData = Schema['ProgressDashboard']
export type Memo = Schema['StudyMemo']
export type PracticeMode = Session['mode']
const put = <T>(path: string, input?: unknown) => api<T>(path, { method: 'PUT', body: JSON.stringify(input) })
const post = <T>(path: string, input: unknown) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(input) })
export const studyApi = {
  session: (id: string) => api<Session>('/sessions/' + encodeURIComponent(id)),
  lesson: (slug: string, mode: PracticeMode = 'dictation') =>
    api<Lesson>('/lessons/' + encodeURIComponent(slug) + '?mode=' + mode),
  dashboard: () => api<DashboardData>('/dashboard'),
  history: () => api<HistoryEntry[]>('/me/history'),
  notes: () => api<Memo[]>('/me/notes'),
  saveNote: (segment: string, text: string, version: number) =>
    put<Schema['SavedNote']>('/segments/' + segment + '/note', { text, version }),
  shadow: (id: string, segment: string) => put<Session>('/sessions/' + id + '/shadowing/' + segment),
  playback: (input: Schema['StudyPlayback']) => put<Schema['StudyPlayback']>('/me/playback', input),
  activity: (id: string, input: Schema['StudyActivity']) =>
    api<void>('/sessions/' + id + '/activity', {
      method: 'POST',
      keepalive: true,
      body: JSON.stringify(input),
    }),
  open: (lesson: Lesson, resume: boolean, clientKey: string, mode: PracticeMode = 'dictation') =>
    post<Session>('/sessions', {
      lessonId: lesson.lessonId,
      revisionId: lesson.revisionId,
      mode,
      resume,
      clientKey,
    } satisfies Schema['StudyOpen']),
  submit: (session: string, input: Submission) => post<Result>('/sessions/' + session + '/attempts', input),
  hint: (session: string, input: Schema['StudyHintRequest']) =>
    post<Hint>('/sessions/' + session + '/hints', input),
  note: (session: string, input: Note) =>
    api<Note>('/sessions/' + session + '/note', { method: 'PUT', body: JSON.stringify(input) }),
}
