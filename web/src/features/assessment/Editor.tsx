import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, History, Lightbulb, Send, CloudCheck } from 'lucide-react'
import { useAuth } from '../auth'
import { api, ApiError } from '../../api/client'
import { useData, Waiting, type Schema } from '../learning/common'
import { modes, message, stamp, TaskPanel, type Kind } from './Queue'
type Version = Schema['DraftVersion']
type Props = { prompt: Schema['WritingPrompt']; parent: string | null }
type Backup = { body: string; base: number }
function backup(key: string): Backup | undefined {
  try {
    const local = JSON.parse(localStorage.getItem(key) || 'null')
    if (typeof local?.body === 'string' && Number.isInteger(local.base)) return local
  } catch {
    /* Browser storage disabled. */
  }
}

export default function Editor(props: Props) {
  const { data, error } = useData<Version[]>('/drafts/' + props.prompt.id)
  const { user } = useAuth()
  if (!data) return <Waiting error={error} />
  return <Composer {...props} initial={data} storage={'fish:writing:' + user?.id + ':' + props.prompt.id} />
}

function EarlierFeedback({ id, parent, prompt }: { id: string; parent: string; prompt: string }) {
  const { data, error } = useData<Schema['TaskDetail']>('/jobs/' + id)
  if (!data) return <Waiting error={error} />
  if (data.submission?.id !== parent || data.submission.promptId !== prompt || !data.feedback) return null
  return (
    <section className="lr-panel">
      <h2>Góp ý bản {data.submission.draftRevision}</h2>
      <details>
        <summary>Xem bài đã nộp</summary>
        <blockquote>{data.submission.body}</blockquote>
      </details>
      {data.feedback.issues.map((issue, i) => (
        <article className="as-issue" key={i}>
          <b>{issue.criterion}</b>
          <p>{issue.note}</p>
          {issue.suggestion}
        </article>
      ))}
      {!data.feedback.issues.length && <p>Không có lỗi nào trong phạm vi kiểm tra thử nghiệm.</p>}
    </section>
  )
}
function Composer({ prompt: p, parent, initial, storage }: Props & { initial: Version[]; storage: string }) {
  const [params] = useSearchParams()
  const earlier = params.get('from')
  const [local] = useState(() => backup(storage))
  const [history, versions] = useState(initial)
  const head = useRef<Version | undefined>(initial[0])
  const [body, change] = useState(local?.body ?? initial[0]?.body ?? '')
  const current = useRef(body)
  const [hints, hint] = useState<string[]>([])
  const [notice, setNotice] = useState(''),
    [error, setError] = useState('')
  const [conflict, setConflict] = useState(
    !!local && local.base !== (initial[0]?.revision ?? 0) && local.body !== initial[0]?.body,
  )
  const [busy, setBusy] = useState(false),
    [job, setJob] = useState('')
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const key = useRef({ payload: '', id: '' })
  const [retry, trigger] = useState(0)
  const path = '/drafts/' + p.id
  const part = p.parts[0]
  const words = body.trim() ? body.trim().split(/\s+/).length : 0
  const dirty = body !== (history[0]?.body ?? '')
  const [preview, select] = useState(0)
  function edit(value: string) {
    current.current = value
    change(value)
    setNotice('')
    try {
      localStorage.setItem(storage, JSON.stringify({ body: value, base: head.current?.revision ?? 0 }))
    } catch {
      setNotice('Không thể lưu trên thiết bị.')
    }
  }
  // Serialize auto-saves with explicit submissions. Each click retains the text visible at click time.
  const save = useCallback(
    (value: string) => {
      const next = queue.current.then(async () => {
        if (head.current?.body === value) return head.current
        const version = await api<Version>(path, {
          method: 'PUT',
          body: { sectionId: part.id, body: value, baseRevision: head.current?.revision ?? 0 },
        })
        head.current = version
        versions((prev) => [version, ...prev.filter((v) => v.revision !== version.revision)])
        const cached = backup(storage)
        if (cached?.body === current.current) {
          try {
            if (value === current.current) localStorage.removeItem(storage)
            else
              localStorage.setItem(storage, JSON.stringify({ body: current.current, base: version.revision }))
          } catch {
            /* Server copy is safe. */
          }
        }
        setNotice('')
        return version
      })
      queue.current = next.catch((e) => {
        if (e instanceof ApiError && e.status === 409) setConflict(true)
        else setNotice(message(e))
      })
      return next
    },
    [part.id, path, storage],
  )

  useEffect(() => {
    if (conflict || !dirty) return
    const t = window.setTimeout(() => void save(body), 750)
    return () => window.clearTimeout(t)
  }, [body, dirty, save, conflict, retry])
  useEffect(() => {
    const online = () => trigger((n) => n + 1)
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  }, [])
  async function resolve(keep: boolean) {
    try {
      const rows = await api<Version[]>(path)
      versions(rows)
      head.current = rows[0]
      edit(keep ? current.current : (rows[0]?.body ?? ''))
      setConflict(false)
      setError('')
    } catch (e) {
      setError(message(e))
    }
  }
  async function submit() {
    if (busy || conflict || !body.trim()) return
    setBusy(true)
    setError('')
    try {
      const draft = await save(body)
      const input = { promptId: p.id, draftRevision: draft.revision, hintIds: hints, parentId: parent }
      const payload = JSON.stringify(input)
      if (key.current.payload !== payload) {
        const token = storage + ':submission:' + payload
        let id = crypto.randomUUID() as string
        try {
          id = sessionStorage.getItem(token) || id
          sessionStorage.setItem(token, id)
        } catch {
          /* In-memory key is retained. */
        }
        key.current = { payload, id }
      }
      const result = await api<Schema['QueueReceipt']>('/writing/submissions', {
        method: 'POST',
        body: { ...input, clientKey: key.current.id },
      })
      setJob(result.jobId)
      try {
        sessionStorage.removeItem(storage + ':submission:' + payload)
      } catch {
        /* Session storage unavailable. */
      }
      key.current = { payload: '', id: '' }
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  const mode = modes[p.mode as Kind]
  const old = history.find((v) => v.revision === preview)
  return (
    <>
      <nav className="lr-tools">
        <Link to={mode[1]}>
          <ArrowLeft /> {mode[0]}
        </Link>
        <Link to="/jobs">
          <History /> Lịch sử xử lý
        </Link>
      </nav>
      <div className="lr-layout">
        <section>
          <article className="lr-panel as-paper">
            <div className="as-kicker">
              {p.level} · {p.taskType} {p.band} · {p.tone}
            </div>
            <h1>{p.title}</h1>
            <p>{p.instructions}</p>
            <blockquote>{part.source}</blockquote>
            <div className="lr-row">
              <strong>Bài viết {parent ? '· Làm lại' : ''}</strong>
              <small>
                {words} từ · {body.length} ký tự
              </small>
            </div>
            <textarea
              aria-label="Bài viết"
              value={body}
              maxLength={20000}
              rows={p.mode === 'SENTENCE' ? 5 : 11}
              onChange={(e) => edit(e.target.value)}
              lang="en"
              placeholder="Write your answer here…"
            />
            <div className="lr-row">
              <small aria-live="polite">
                <CloudCheck />{' '}
                {conflict
                  ? 'Cần đối chiếu bản nháp'
                  : notice ||
                    (dirty
                      ? 'Đang chờ lưu…'
                      : history[0]
                        ? 'Đã lưu bản ' + history[0].revision
                        : 'Tự lưu khi bạn viết')}
              </small>
              {notice && !conflict && <button onClick={() => trigger((n) => n + 1)}>Thử lưu lại</button>}
              <button
                className="lr-primary"
                disabled={busy || conflict || !body.trim()}
                onClick={() => void submit()}
              >
                <Send /> {busy ? 'Đang gửi…' : 'Nộp bài'}
              </button>
            </div>
            {conflict && (
              <div className="as-callout">
                <b>Bản trên máy chủ đã thay đổi.</b>
                <p>Chọn nội dung để tiếp tục. Các bản cũ vẫn nằm trong lịch sử.</p>
                <div className="lr-tools">
                  <button onClick={() => void resolve(true)}>Giữ nội dung đang viết</button>
                  <button onClick={() => void resolve(false)}>Dùng bản máy chủ</button>
                </div>
              </div>
            )}
            {error && <p role="alert">{error}</p>}
          </article>
          {job && <TaskPanel key={job} id={job} compact />}
        </section>
        <aside>
          {parent && earlier && /^[a-f0-9-]{36}$/.test(earlier) && (
            <EarlierFeedback id={earlier} parent={parent} prompt={p.id} />
          )}
          <section className="lr-panel">
            <div className="lr-row">
              <h2>Yêu cầu</h2>
              <b>
                {words} / {p.targetWords} từ
              </b>
            </div>
            <progress aria-label="Số từ" value={words} max={p.targetWords} />
            <ul>
              {p.requirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            {part.hints.map((text, i) =>
              i < hints.length ? (
                <p key={i} className="as-callout">
                  {text}
                </p>
              ) : i === hints.length ? (
                <button key={i} onClick={() => hint([...hints, String(i + 1)])}>
                  <Lightbulb /> Gợi ý {i + 1}
                </button>
              ) : null,
            )}
          </section>
          <section className="lr-panel">
            <h2>Lịch sử phiên bản</h2>
            {!history.length ? (
              <small>Chưa có bản đã lưu.</small>
            ) : (
              <>
                <select
                  aria-label="Chọn phiên bản"
                  value={preview}
                  onChange={(e) => select(Number(e.target.value))}
                >
                  <option value={0}>Chọn bản đã lưu</option>
                  {history.map((v) => (
                    <option key={v.revision} value={v.revision}>
                      Bản {v.revision} · {stamp(v.updatedAt)}
                    </option>
                  ))}
                </select>
                {old && (
                  <>
                    <blockquote>{old.body || '(Bản trống)'}</blockquote>
                    <button disabled={conflict} onClick={() => edit(old.body)}>
                      Khôi phục bản {old.revision}
                    </button>
                  </>
                )}
              </>
            )}
          </section>
          <small>Mỗi lượt chấm thử dùng một bản đã lưu. Bạn vẫn có thể viết tiếp khi chờ góp ý.</small>
        </aside>
      </div>
    </>
  )
}
