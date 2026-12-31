import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { useData, Waiting, type Schema } from './common'
import { api } from '../../api/client'

type Subtitles = Schema['PersonalSubtitles']
export default function SubtitlesPage() {
  const { slug } = useParams(),
    name = slug === 'coffee' ? 'coffee-with-a-friend' : slug!
  const path = '/my-lessons/' + encodeURIComponent(name)
  const subs = useData<Subtitles>(path),
    lesson = useData<Schema['CatalogDetail']>('/lessons/' + encodeURIComponent(name))
  if (!subs.data || !lesson.data) return <Waiting error={subs.error || lesson.error} />
  return <Editor key={path} path={path} initial={subs.data} detail={lesson.data} />
}
function Editor({
  initial,
  path,
  detail,
}: {
  initial: Subtitles
  path: string
  detail: Schema['CatalogDetail']
}) {
  const [draft, edit] = useState(initial),
    [busy, wait] = useState(false),
    [notice, say] = useState('')
  const { segments } = draft
  const replace = (lines: typeof segments) => {
    edit({ ...draft, segments: lines })
    say('')
  }
  function patch(index: number, change: Partial<(typeof segments)[number]>) {
    replace(segments.map((s, i) => (index === i ? { ...s, ...change } : s)))
  }
  async function save() {
    wait(true)
    try {
      const data = await api<Subtitles>(path, { method: 'PUT', body: JSON.stringify(draft) })
      edit(data)
      say('Đã lưu phụ đề riêng · Lần ' + data.version)
    } catch (e) {
      say((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="learn">
      <Link className="lr-back" to="/community-lessons/mine">
        <ArrowLeft />
        Bài của tôi
      </Link>
      <header className="lr-heading">
        <h1>Sửa phụ đề</h1>
        <p>
          {detail.lesson.title} · Thời lượng {detail.lesson.durationMs} ms · Chỉ bạn xem được các thay đổi
          này.
        </p>
      </header>
      {detail.media?.kind === 'video' ? (
        <video controls src={detail.media.url} />
      ) : (
        <audio controls src={detail.media?.url} />
      )}
      {draft.revisionId !== detail.lesson.revisionId && (
        <p role="alert">
          Bài gốc đã thay đổi.{' '}
          <button onClick={() => edit({ ...draft, revisionId: detail.lesson.revisionId })}>
            Dùng mốc của tôi cho bản mới
          </button>
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <fieldset disabled={busy}>
          {segments.map((line, i) => (
            <section key={i} className="lr-panel">
              <div className="lr-row">
                <h3>Câu {i + 1}</h3>
                <div className="lr-tools">
                  <label>
                    Từ (ms)
                    <input
                      type="number"
                      min={0}
                      required
                      value={line.startMs}
                      onChange={(e) => patch(i, { startMs: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Đến (ms)
                    <input
                      type="number"
                      min={1}
                      max={detail.lesson.durationMs}
                      required
                      value={line.endMs}
                      onChange={(e) => patch(i, { endMs: Number(e.target.value) })}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={'Xóa câu ' + (i + 1)}
                    disabled={segments.length === 1}
                    onClick={() => replace(segments.filter((_, n) => n !== i))}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
              <div className="lr-fields">
                <label>
                  Tiếng Anh
                  <input
                    required
                    maxLength={3000}
                    value={line.textEn}
                    onChange={(e) => patch(i, { textEn: e.target.value })}
                  />
                </label>
                <label>
                  Tiếng Việt
                  <input
                    maxLength={3000}
                    value={line.translationVi ?? ''}
                    onChange={(e) => patch(i, { translationVi: e.target.value })}
                  />
                </label>
              </div>
            </section>
          ))}
          <div className="lr-tools">
            <button
              type="button"
              onClick={() => {
                const end = detail.lesson.durationMs,
                  last = segments[segments.length - 1],
                  lines = [...segments]
                let start = last.endMs
                if (start >= end) {
                  start = Math.floor((last.startMs + end) / 2)
                  lines[lines.length - 1] = { ...last, endMs: start }
                }
                replace([
                  ...lines,
                  { startMs: start, endMs: end, textEn: '', translationVi: '', speaker: '' },
                ])
              }}
            >
              <Plus />
              Thêm câu
            </button>
            <button className="lr-primary">Lưu phụ đề</button>
            <span role="status">{notice}</span>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
