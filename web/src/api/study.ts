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
const post = <T>(path: string, input: unknown) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(input) })
export const studyApi = {
  session: (id: string) => api<Session>('/sessions/' + encodeURIComponent(id)),
  lesson: (slug: string) => api<Lesson>('/lessons/' + encodeURIComponent(slug) + '?mode=dictation'),
  open: (lesson: Lesson, resume: boolean, clientKey: string) =>
    post<Session>('/sessions', {
      lessonId: lesson.lessonId,
      revisionId: lesson.revisionId,
      mode: 'dictation',
      resume,
      clientKey,
    } satisfies Schema['StudyOpen']),
  submit: (session: string, input: Submission) => post<Result>('/sessions/' + session + '/attempts', input),
  hint: (session: string, input: Schema['StudyHintRequest']) =>
    post<Hint>('/sessions/' + session + '/hints', input),
  note: (session: string, input: Note) =>
    api<Note>('/sessions/' + session + '/note', { method: 'PUT', body: JSON.stringify(input) }),
}
