import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, CheckCircle2, History, RotateCcw, Trash2 } from 'lucide-react'
import { api } from '../../api/client'
import { useAuth } from '../auth'
import { Waiting, type Schema } from '../learning/common'
import './assessment.css'

export type Kind = 'SENTENCE' | 'PARAGRAPH' | 'EMAIL' | 'IELTS'
export const modes: Record<Kind, [string, string, string]> = {
  SENTENCE: ['Dịch câu', '/writing', '/writing/translate'],
  PARAGRAPH: ['Dịch đoạn', '/writing/paragraph', '/writing/paragraph/practice'],
  EMAIL: ['TOEIC Writing', '/writing/email', '/writing/email/practice'],
  IELTS: ['IELTS Writing', '/writing/ielts', '/writing/ielts/practice'],
}
export function start(prompt: Schema['WritingPrompt']) {
  return modes[prompt.mode as Kind][2] + '?prompt=' + encodeURIComponent(prompt.id)
}
export const stamp = (value: string) =>
  new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
export const pending = (state: string) => state === 'QUEUED' || state === 'RUNNING'
export const message = (err: unknown) => (err instanceof Error ? err.message : 'Chưa gửi được. Hãy thử lại.')
const criteriaNames: Record<string, string> = {
  'sentence-v1': 'Dịch câu',
  'paragraph-v1': 'Dịch đoạn',
  'email-v1': 'TOEIC Writing',
  'ielts-v1': 'IELTS Writing',
  'speech-v1': 'Shadowing',
  'import-v1': 'Phụ đề',
}
const titles: Record<string, string> = {
  WRITING: 'Góp ý bài viết',
  SPEECH: 'Kết quả bản ghi',
  IMPORT: 'Tạo phụ đề',
}
const states: Record<string, string> = {
  SUCCEEDED: 'Đã xong',
  FAILED: 'Xử lý lỗi',
  CANCELLED: 'Đã hủy',
  QUEUED: 'Đang chờ',
  RUNNING: 'Đang xử lý',
}
type Task = Schema['TaskInfo']
export function resultLink(job: Task) {
  return job.kind === 'WRITING' ? '/writing/result?job=' + job.id : '/jobs/' + job.id
}
export function useJobs() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['jobs', user?.id],
    queryFn: () => api<Schema['TaskList']>('/jobs'),
    gcTime: 0,
    refetchInterval: (q) => (q.state.data?.items.some((t) => pending(t.state)) ? 1800 : false),
  })
}
export function HistoryPanel({ all = false }: { all?: boolean }) {
  const { data, error } = useJobs()
  if (!data) return <Waiting error={error} />
  const items = all ? data.items : data.items.filter((i) => i.kind === 'WRITING').slice(0, 4)
  return (
    <div className="lr-panel as-history">
      <h2>
        <History /> {all ? 'Lịch sử xử lý' : 'Bài đã nộp'}
      </h2>
      <div className="as-quota">
        <strong>
          {data.remaining} / {data.limit} lượt
        </strong>{' '}
        còn lại hôm nay
      </div>
      {items.map((t) => (
        <Link key={t.id} to={resultLink(t)}>
          <span>
            <b>{titles[t.kind]}</b>
            <small>
              {stamp(t.createdAt)} · {criteriaNames[t.rubricVersion] ?? t.rubricVersion}
            </small>
          </span>
          <span>
            {states[t.state]} <ArrowRight />
          </span>
        </Link>
      ))}
      {!items.length && <p>Chưa có tác vụ nào.</p>}
      {!all && (
        <Link to="/jobs">
          Xem tất cả lượt xử lý <ArrowRight />
        </Link>
      )}
    </div>
  )
}

export function TaskPanel({ id, compact = false }: { id: string; compact?: boolean }) {
  const { user } = useAuth()
  const query = useQuery({
    queryKey: ['task', user?.id, id],
    queryFn: () => api<Schema['TaskDetail']>('/jobs/' + id),
    gcTime: 0,
    refetchInterval: (q) => (q.state.data && pending(q.state.data.job.state) ? 1100 : false),
    refetchOnWindowFocus: false,
  })
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const data = query.data
  if (!data) return <Waiting error={query.error} />
  const { job, feedback, submission, recording } = data
  async function update(action: 'cancel' | 'delete') {
    setBusy(true)
    try {
      if (action === 'cancel') await api('/jobs/' + id + '/cancel', { method: 'POST' })
      else if (recording) await api('/recordings/' + recording.recordingRef, { method: 'DELETE' })
      setError('')
      await query.refetch()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  const active = pending(job.state)
  const kind = job.kind
  const label =
    kind === 'IMPORT' ? 'Đang tạo phụ đề' : kind === 'SPEECH' ? 'Đang kiểm tra bản ghi' : 'Chưa chấm xong'
  const redo = submission
    ? '/writing/retry?prompt=' + submission.promptId + '&parent=' + submission.id + '&from=' + job.id
    : kind === 'IMPORT'
      ? '/imports'
      : '/shadowing'
  return (
    <section className="lr-panel as-status" aria-live="polite">
      <div className="lr-row">
        <h2>
          {titles[kind]}
          {submission ? ' · Bản ' + submission.draftRevision : ''}
        </h2>
        <small>Còn {data.remaining} lượt</small>
      </div>
      {active && (
        <div className="lr-tools">
          <b>
            {label}… {job.stage === 'RETRY' ? 'Đang thử lại lần ' + (job.attempts + 1) : ''}
          </b>
          <button disabled={busy} onClick={() => void update('cancel')}>
            Hủy yêu cầu
          </button>
        </div>
      )}
      {job.state === 'CANCELLED' && <p>Đã hủy và hoàn lượt.</p>}
      {job.state === 'FAILED' && (
        <p role="alert">
          {job.errorCode === 'INVALID_SUBTITLES'
            ? 'Phụ đề không hợp lệ. Kiểm tra từng dòng tiếng Anh.'
            : job.errorCode === 'RECORDING_UNAVAILABLE'
              ? 'Bản ghi không còn khả dụng.'
              : 'Dịch vụ xử lý gặp lỗi.'}{' '}
          Đã hoàn lượt. {job.retryable && 'Bạn có thể thử lại.'}
        </p>
      )}
      {job.state === 'SUCCEEDED' && kind === 'IMPORT' && (
        <Link className="lr-primary" to={'/imports/' + job.resultRef}>
          Xem và sửa phụ đề <ArrowRight />
        </Link>
      )}
      {compact && feedback && (
        <Link className="lr-primary" to={resultLink(job)}>
          Xem góp ý <ArrowRight />
        </Link>
      )}
      {!compact && (
        <>
          {submission && (
            <>
              <h3>Bài đã nộp · {submission.wordCount} từ</h3>
              <blockquote>{submission.body}</blockquote>
            </>
          )}
          {feedback && (
            <>
              <div className="as-callout">
                <strong>
                  {feedback.score == null
                    ? 'Chưa công bố điểm tham khảo'
                    : 'Điểm tham khảo ' + feedback.score + ' / ' + feedback.scale}
                </strong>
                <p>
                  Chấm thử ·{' '}
                  {kind === 'SPEECH'
                    ? 'Chỉ đo thời lượng và âm lượng, chưa đánh giá phát âm.'
                    : 'Kiểm tra độ dài, cấu trúc và dấu câu. Kết quả không quy đổi sang điểm thi.'}
                </p>
                <small>
                  {job.rubricVersion} · {job.providerVersion}
                  {!feedback.reviewed && ' · Đang chờ biên tập viên đối chiếu mẫu'}
                </small>
              </div>
              {Object.entries(feedback.metrics).map(([name, mark]) => (
                <div key={name}>
                  {name} · {mark}/{feedback.scale}
                  <progress max={feedback.scale} value={mark} />
                </div>
              ))}
              <h3>Góp ý theo tiêu chí</h3>
              {feedback.issues.map((issue, i) => (
                <article className="as-issue" key={i}>
                  <b>{issue.criterion}</b>
                  <p>{issue.note}</p>
                  {issue.suggestion}
                </article>
              ))}
              {!feedback.issues.length && (
                <p>
                  <CheckCircle2 /> Các kiểm tra thử nghiệm đều đạt.
                </p>
              )}
            </>
          )}
        </>
      )}
      {kind === 'SPEECH' &&
        (recording ? (
          <div className="lr-tools">
            <small>Tự xóa bản ghi lúc {stamp(recording.expiresAt)}</small>
            <button disabled={busy} onClick={() => void update('delete')}>
              <Trash2 /> Xóa bản ghi đã gửi
            </button>
          </div>
        ) : (
          <p>Máy chủ không còn giữ âm thanh.</p>
        ))}
      {!compact && !active && !(kind === 'IMPORT' && job.state === 'SUCCEEDED') && (
        <Link to={redo} className="lr-primary">
          <RotateCcw /> {submission ? 'Làm lại' : kind === 'SPEECH' ? 'Tiếp tục luyện nói' : 'Nhập lại'}
        </Link>
      )}
      {(error || query.error) && <p role="alert">{error || query.error?.message}</p>}
    </section>
  )
}
export function Jobs({ id }: { id?: string }) {
  const [params] = useSearchParams()
  const job = id || params.get('job')
  return (
    <div className="learn as-page">
      <nav className="lr-tools">
        <Link to="/writing">
          <ArrowLeft /> Luyện viết
        </Link>
        <Link to="/imports">Nhập bài</Link>
        <Link to="/shadowing">Shadowing</Link>
        {job && <Link to="/jobs">Lịch sử xử lý</Link>}
      </nav>
      {job ? <TaskPanel id={job} key={job} /> : <HistoryPanel all />}
    </div>
  )
}
