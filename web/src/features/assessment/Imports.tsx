import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, History, Play, Plus, Trash2, Video } from 'lucide-react'
import { api } from '../../api/client'
import type { CatalogPage, Segment } from '../../api/catalog'
import { useData, Waiting, type Schema } from '../learning/common'
import { Jobs, message } from './Queue'
type Lesson = Schema['ImportedLesson']

function videoId(input: string) {
  try {
    const url = new URL(input.trim())
    if (url.protocol !== 'https:') return
    const value =
      url.hostname === 'youtu.be'
        ? url.pathname.slice(1)
        : ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname) &&
            url.pathname === '/watch'
          ? url.searchParams.get('v')
          : null
    if (value && /^[a-zA-Z0-9_-]{11}$/.test(value)) return 'youtube:' + value
  } catch {
    /* Show validation in the form. */
  }
}
export default function Imports() {
  const { id } = useParams()
  const [params] = useSearchParams()
  if (params.get('dialog') === 'processing') return <Jobs />
  return (
    <div className="learn as-page">
      <nav className="lr-tools">
        <Link to="/topics">← Thư viện</Link>
        <Link to="/imports">
          <Video /> Tạo bài học
        </Link>
        <Link to="/jobs">
          <History /> Lịch sử xử lý
        </Link>
      </nav>
      {id ? <Preview key={id} id={id} /> : <Create />}
    </div>
  )
}
function Create() {
  const [cursor, page] = useState(0)
  const { data: catalog, error: catalogError } = useData<CatalogPage>(
    '/lessons?tier=FREE&limit=24&cursor=' + cursor,
  )
  const { data, error: loadError } = useData<Lesson[]>('/imports')
  const [external, setExternal] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const [title, setTitle] = useState(''),
    [source, setSource] = useState('')
  const pending = useRef({ form: '', key: '' })
  const navigate = useNavigate()
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const sourceRef = external ? videoId(source) : source
    if (!sourceRef) {
      setError(
        'Hãy chọn bài hoặc nhập đúng liên kết YouTube dạng https://youtu.be/… hoặc youtube.com/watch?v=…',
      )
      return
    }
    const input = {
      sourceRef,
      title,
      visibility: form.get('visibility') || 'PRIVATE',
      transcript: form.get('transcript') || '',
      consent: form.has('consent'),
    }
    if (pending.current.form !== JSON.stringify(input))
      pending.current = { form: JSON.stringify(input), key: crypto.randomUUID() }
    setBusy(true)
    setError('')
    try {
      const receipt = await api<Schema['QueueReceipt']>('/imports', {
        method: 'POST',
        body: { ...input, clientKey: pending.current.key },
      })
      navigate('/topics?dialog=processing&job=' + receipt.jobId)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <header className="lr-heading">
        <h1>Tạo bài học</h1>
        <p>Chọn nguồn, xem trước từng câu rồi chỉnh thời gian trước khi đăng.</p>
      </header>
      <div className="lr-layout">
        <form className="lr-panel as-form" onSubmit={submit}>
          <div className="lr-tools">
            {['Từ thư viện', 'Video YouTube'].map((name, i) => (
              <button
                type="button"
                key={name}
                aria-pressed={external === !!i}
                onClick={() => {
                  setExternal(!!i)
                  setSource('')
                  setTitle('')
                  setError('')
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {external ? (
            <label>
              Liên kết YouTube
              <input
                required
                type="url"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="https://youtu.be/…"
              />
            </label>
          ) : (
            <>
              <label>
                Bài miễn phí
                <select
                  required
                  value={source}
                  onChange={(e) => {
                    setSource(e.target.value)
                    setTitle(catalog?.items.find((c) => c.slug === e.target.value)?.title || '')
                  }}
                >
                  <option value="">Chọn một bài trong thư viện</option>
                  {catalog?.items
                    .filter((c) => !c.locked && c.tier === 'FREE')
                    .map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.title}
                      </option>
                    ))}
                </select>
              </label>
              {(cursor > 0 || catalog?.hasMore) && (
                <div className="lr-tools">
                  <button
                    type="button"
                    disabled={!cursor}
                    onClick={() => {
                      page(cursor - 24)
                      setSource('')
                      setTitle('')
                    }}
                  >
                    Trang trước
                  </button>
                  <small>Trang {cursor / 24 + 1}</small>
                  <button
                    type="button"
                    disabled={!catalog?.hasMore}
                    onClick={() => {
                      page(cursor + 24)
                      setSource('')
                      setTitle('')
                    }}
                  >
                    Trang sau
                  </button>
                </div>
              )}
              {catalogError && <p role="alert">{catalogError.message}</p>}
              <small>Bài thư viện chỉ dùng để học riêng tư. Hệ thống giữ mốc thời gian gốc.</small>
            </>
          )}
          <label>
            Tên bài học
            <input maxLength={160} required value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          {external && (
            <>
              <label>
                Phụ đề do bạn cung cấp
                <textarea
                  name="transcript"
                  rows={7}
                  maxLength={40000}
                  required
                  placeholder={'Good morning! | Chào buổi sáng!\nHow are you?'}
                />
              </label>
              <small>
                Mỗi dòng một câu tiếng Anh. Có thể thêm bản dịch sau dấu |. Hệ thống ước tính mốc theo số từ,
                không tải video hay tự nhận dạng giọng nói.
              </small>
              <label>
                Phạm vi sau khi đăng
                <select name="visibility">
                  <option value="PRIVATE">Chỉ mình tôi</option>
                  <option value="COMMUNITY">Cộng đồng</option>
                </select>
              </label>
            </>
          )}
          <label className="as-check">
            <input key={external ? 'video' : 'catalog'} name="consent" type="checkbox" required /> Tôi có
            quyền sử dụng nội dung và chia sẻ theo phạm vi đã chọn.
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="lr-primary" disabled={busy}>
            {busy ? 'Đang gửi…' : 'Tạo phụ đề'} <ArrowRight />
          </button>
        </form>
        <aside className="lr-panel as-history">
          <h2>Bài đã nhập</h2>
          {!data ? (
            <Waiting error={loadError} />
          ) : !data.length ? (
            <p>Bản xem trước sẽ xuất hiện ở đây khi xử lý xong.</p>
          ) : (
            data.map((l) => (
              <Link key={l.id} to={'/imports/' + l.id}>
                <span>
                  {l.title}
                  <small>
                    {l.owner ? 'Của tôi' : 'Cộng đồng'} · {l.published ? 'Đã đăng' : 'Bản xem trước'}
                  </small>
                </span>
                <ArrowRight />
              </Link>
            ))
          )}
        </aside>
      </div>
    </>
  )
}

function Preview({ id }: { id: string }) {
  const { data, error } = useData<Lesson>('/imports/' + id)
  if (!data) return <Waiting error={error} />
  return <Subtitles initial={data} />
}
function Subtitles({ initial }: { initial: Lesson }) {
  const [lesson, setLesson] = useState(initial)
  const [lines, setLines] = useState(lesson.segments)
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false)
  const media = useRef<HTMLVideoElement>(null)
  const until = useRef(0)
  const editable = lesson.owner
  const invalid = lines.findIndex(
    (line, i) =>
      !Number.isFinite(line.startMs) ||
      !Number.isFinite(line.endMs) ||
      line.startMs < (lines[i - 1]?.endMs || 0) ||
      line.endMs <= line.startMs ||
      !line.textEn.trim() ||
      line.endMs > (lesson.durationMs || 14400000),
  )
  function update(index: number, change: Partial<Segment>) {
    setLines((prev) => prev.map((line, i) => (index === i ? { ...line, ...change } : line)))
    setSaved(false)
  }
  async function publish(e: FormEvent) {
    e.preventDefault()
    if (invalid !== -1 || !lines.length) return
    setBusy(true)
    setError('')
    try {
      const result = await api<Lesson>('/imports/' + lesson.id + '/publish', {
        method: 'PUT',
        body: { version: lesson.version, segments: lines },
      })
      setLesson(result)
      setSaved(true)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  function play(line: Segment) {
    const el = media.current
    if (!el) return
    until.current = line.endMs
    el.currentTime = line.startMs / 1000
    void el.play().catch(() => setError('Chưa thể phát nguồn. Hãy mở lại bài gốc.'))
  }
  const audio = lesson.mediaUrl?.match(/\.(wav|mp3|ogg|m4a)(\?|$)/i)
  return (
    <>
      <header className="lr-heading">
        <h1>{lesson.title}</h1>
        <p>
          {lesson.published ? 'Đã đăng' : 'Xem trước phụ đề'} ·{' '}
          {lesson.visibility === 'COMMUNITY' ? 'Cộng đồng' : 'Riêng tư'} · {lines.length} câu
        </p>
      </header>
      <form className="lr-layout lr-desk" onSubmit={publish}>
        <aside className="lr-panel as-media">
          <h2>{lesson.mediaUrl ? 'Nguồn thư viện' : 'Video YouTube'}</h2>
          {lesson.mediaUrl ? (
            <video
              className={audio ? 'as-audio' : ''}
              controls
              ref={media}
              src={lesson.mediaUrl}
              onTimeUpdate={(e) => {
                if (until.current && e.currentTarget.currentTime >= until.current / 1000) {
                  e.currentTarget.pause()
                  until.current = 0
                }
              }}
            />
          ) : (
            <p>Chọn “Mở video” ở mỗi câu để kiểm tra mốc trên YouTube. Thời gian ban đầu chỉ là ước tính.</p>
          )}
          {editable && (
            <>
              <p>Nhập mốc bằng mili giây. Các câu không được chồng nhau.</p>
              {invalid >= 0 && <p role="alert">Kiểm tra mốc hoặc nội dung câu {invalid + 1}.</p>}
              <button disabled={busy || invalid !== -1 || !lines.length} className="lr-primary">
                {lesson.published ? 'Cập nhật phụ đề' : 'Đăng bài học'}
              </button>
              {saved && <p role="status">Đã lưu phụ đề · Phiên bản {lesson.version}</p>}
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </aside>
        <fieldset disabled={busy}>
          {lines.map((line, i) => (
            <article key={i} className="lr-panel as-cue">
              <div className="lr-tools">
                <strong>Câu {i + 1}</strong>
                {lesson.mediaUrl ? (
                  <button type="button" onClick={() => play(line)}>
                    <Play /> Nghe câu
                  </button>
                ) : (
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={
                      'https://youtu.be/' +
                      lesson.sourceRef.slice(8) +
                      '?t=' +
                      Math.floor(line.startMs / 1000)
                    }
                  >
                    Mở video ↗
                  </a>
                )}
                {editable && (
                  <button
                    type="button"
                    aria-label={'Xóa câu ' + (i + 1)}
                    onClick={() => {
                      setLines(lines.filter((_, n) => n !== i))
                      setSaved(false)
                    }}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
              {editable ? (
                <>
                  <div className="as-times">
                    {(['startMs', 'endMs'] as const).map((k) => (
                      <label key={k}>
                        {k === 'startMs' ? 'Bắt đầu' : 'Kết thúc'} (ms)
                        <input
                          required
                          type="number"
                          min={0}
                          value={Number.isFinite(line[k]) ? line[k] : ''}
                          onChange={(e) => update(i, { [k]: e.target.valueAsNumber })}
                        />
                      </label>
                    ))}
                  </div>
                  <label>
                    Tiếng Anh
                    <textarea
                      required
                      maxLength={3000}
                      rows={2}
                      value={line.textEn}
                      onChange={(e) => update(i, { textEn: e.target.value })}
                    />
                  </label>
                  <label>
                    Tiếng Việt
                    <input
                      maxLength={3000}
                      value={line.translationVi}
                      onChange={(e) => update(i, { translationVi: e.target.value })}
                    />
                  </label>
                </>
              ) : (
                <>
                  <h3>{line.textEn}</h3>
                  <p>{line.translationVi}</p>
                </>
              )}
            </article>
          ))}
          {editable && lines.length < 300 && (
            <button
              type="button"
              onClick={() => {
                const startMs = lines.at(-1)?.endMs || 0
                setLines([
                  ...lines,
                  { startMs, endMs: startMs + 2000, textEn: '', translationVi: '', speaker: '' },
                ])
                setSaved(false)
              }}
            >
              <Plus /> Thêm câu
            </button>
          )}
        </fieldset>
      </form>
    </>
  )
}
