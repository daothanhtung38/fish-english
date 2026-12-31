import { useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, FilePenLine, Plus, Shuffle } from 'lucide-react'
import { useData, Waiting, type Schema } from '../learning/common'
import { api } from '../../api/client'
import { HistoryPanel, Jobs, modes, start, message, type Kind } from './Queue'
import Editor from './Editor'

type Prompt = Schema['WritingPrompt']
const kinds = Object.keys(modes) as Kind[]
const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export default function Writing() {
  const { pathname } = useLocation()
  const { id } = useParams()
  if (pathname.startsWith('/jobs') || pathname.endsWith('/result') || pathname.endsWith('/feedback'))
    return <Jobs id={id} />
  return (
    <div className="learn as-page">
      {pathname === '/writing/custom' ? <Custom /> : <Library key={pathname} />}
    </div>
  )
}
function Library() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const { data, error } = useData<Prompt[]>('/writing/prompts')
  const kind = kinds.find((k) => modes[k].includes(pathname)) || 'SENTENCE'
  const [level, setLevel] = useState(''),
    [topic, setTopic] = useState('')
  const navigate = useNavigate()
  if (!data) return <Waiting error={error} />
  const rows = data.filter((p) => p.mode === kind)
  if (pathname.endsWith('/retry') || pathname === modes[kind][2]) {
    const preferred = { SENTENCE: 'directions', EMAIL: 'reschedule', PARAGRAPH: 'lakeside', IELTS: 'exams' }[
      kind
    ]
    const prompt = data.find((p) => p.id === (params.get('prompt') || preferred))
    if (!prompt) return <Link to="/writing">Không tìm thấy đề. Quay lại luyện viết</Link>
    return <Editor key={prompt.id + params.get('parent')} prompt={prompt} parent={params.get('parent')} />
  }
  const choices = rows.filter((p) => (!level || p.level === level) && (!topic || p.topic === topic))
  return (
    <>
      <header className="lr-heading lr-row">
        <div>
          <h1>Luyện viết</h1>
          <p>Chọn đề, viết bằng tiếng Anh và sửa bài theo từng tiêu chí.</p>
        </div>
        <Link className="lr-primary" to="/writing/custom">
          <Plus /> Tạo đề riêng
        </Link>
      </header>
      <div className="lr-layout">
        <section>
          <nav className="lr-tools" aria-label="Dạng bài viết">
            {kinds.map((k) => (
              <NavLink end key={k} to={modes[k][1]}>
                {modes[k][0]}
              </NavLink>
            ))}
          </nav>
          <div className="lr-tools">
            <select aria-label="Trình độ" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">Mọi trình độ</option>
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <select aria-label="Chủ đề" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">Mọi chủ đề</option>
              {Array.from(new Set(rows.map((p) => p.topic))).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <button
              disabled={!choices.length}
              onClick={() => navigate(start(choices[Math.floor(Math.random() * choices.length)]))}
            >
              <Shuffle /> Đề ngẫu nhiên
            </button>
          </div>
          <div className="as-prompts">
            {choices.map((p) => (
              <Link key={p.id} to={start(p)}>
                <span className="as-level">{p.level}</span>
                <div>
                  <small>
                    {p.topic} · {p.taskType} {p.band}
                  </small>
                  <h2>{p.title}</h2>
                  <p>{p.instructions}</p>
                  <small>
                    {p.targetWords} từ · {p.tone}
                  </small>
                </div>
                <ArrowRight />
              </Link>
            ))}
            {!choices.length && (
              <button
                onClick={() => {
                  setLevel('')
                  setTopic('')
                }}
              >
                Chưa có đề phù hợp · Xóa bộ lọc
              </button>
            )}
          </div>
        </section>
        <aside>
          <HistoryPanel />
          <div className="as-callout">
            <b>
              <FilePenLine /> Góc viết của bạn
            </b>
            <p>
              Bản nháp tự lưu sau mỗi lần dừng gõ. Bạn có thể mở lại cùng đề để viết tiếp hoặc khôi phục bản
              trước.
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}
function Custom() {
  const navigate = useNavigate()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    const form = new FormData(e.currentTarget)
    try {
      const row = await api<Prompt>('/writing/prompts', {
        method: 'POST',
        body: { ...Object.fromEntries(form), targetWords: Number(form.get('targetWords')) },
      })
      navigate(start(row))
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <nav className="lr-tools">
        <Link to="/writing">← Luyện viết</Link>
      </nav>
      <form className="lr-panel as-form" onSubmit={submit}>
        <h1>Đề viết của bạn</h1>
        <label>
          Tiêu đề
          <input name="title" required maxLength={200} />
        </label>
        <div className="lr-tools">
          <label>
            Dạng bài
            <select name="mode">
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {modes[k][0]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Trình độ
            <select name="level" defaultValue="A2">
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Mục tiêu số từ
            <input name="targetWords" type="number" min="1" max="1000" defaultValue={40} required />
          </label>
        </div>
        <label>
          Nội dung đề
          <textarea
            rows={6}
            name="source"
            maxLength={4000}
            required
            placeholder="Dán nội dung cần dịch hoặc yêu cầu của bài viết…"
          />
        </label>
        <small>Đề riêng chỉ hiển thị trong tài khoản của bạn.</small>
        {error && <p role="alert">{error}</p>}
        <button className="lr-primary" disabled={busy}>
          Tạo đề và viết <ArrowRight />
        </button>
      </form>
    </>
  )
}
