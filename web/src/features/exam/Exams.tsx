import { useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Headphones,
  History as Recent,
  Timer,
  Volume2,
  Play,
  Layers,
  FileCheck2,
  LockKeyhole,
} from 'lucide-react'
import { api } from '../../api/client'
import { useAuth } from '../auth'
import {
  ExamState,
  modeName,
  resultUrl,
  roomUrl,
  totals,
  useExamData,
  type History,
  type Paper,
  type Run,
  type SetInfo,
} from './data'
import './exam.css'

function Summary({ paper }: { paper: Paper }) {
  const { count, seconds } = totals(paper.parts)
  return (
    <div className="ex-facts">
      <span>
        <FileCheck2 />
        {count} câu
      </span>
      <span>
        <Timer />
        {Math.ceil(seconds / 60)} phút
      </span>
      <span>
        <Layers />
        {paper.parts.length} phần
      </span>
    </div>
  )
}
function Attempts({ family }: { family: string }) {
  const q = useExamData<History[]>('/exam-runs')
  const [all, expand] = useState(false)
  const rows = q.data?.filter((r) => r.family === family)
  if (!rows?.length) return q.error ? <ExamState error={q.error} retry={q.refetch} /> : null
  return (
    <section className="ex-history">
      <h2>
        <Recent />
        Lượt làm của bạn
      </h2>
      <div className="ex-card">
        {rows.slice(0, all ? rows.length : 4).map((r) => (
          <Link
            className="ex-line"
            key={r.id}
            to={r.status === 'SUBMITTED' ? resultUrl(r.id) : roomUrl(r.id)}
          >
            <div>
              <strong>{r.title}</strong>
              <small>
                {modeName(r.mode)} · {new Date(r.startedAt).toLocaleString('vi-VN')}
              </small>
            </div>
            <b>
              {r.status === 'SUBMITTED'
                ? r.raw + ' / ' + r.total + ' đúng'
                : r.status === 'PAUSED'
                  ? 'Đang tạm dừng'
                  : 'Làm tiếp'}{' '}
              <ArrowRight />
            </b>
          </Link>
        ))}
      </div>
      {rows.length > 4 && (
        <button className="ex-link" onClick={() => expand(!all)}>
          {all ? 'Thu gọn' : 'Xem thêm lượt làm'}
        </button>
      )}
    </section>
  )
}
function Configure({ paper, back }: { paper: Paper; back: string }) {
  const [picked, setPicked] = useState(paper.parts.map((p) => p.code))
  const [mode, setMode] = useState('MOCK')
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  const [audioError, setAudioError] = useState(false)
  const nav = useNavigate()
  const token = useRef({ config: '', key: '' })
  const selected = paper.parts.filter((p) => picked.includes(p.code))
  const { count, seconds } = totals(selected)
  const all = selected.length === paper.parts.length
  const audio = selected.some((p) => p.skill === 'LISTENING')
  const staff = useAuth().user?.roles.some((r) => ['ADMIN', 'EDITOR'].includes(r))
  const locked = paper.tier !== 'FREE' && !staff
  async function start() {
    if (!count || busy) return
    wait(true)
    report('')
    const config = JSON.stringify([picked, mode, paper.version])
    if (token.current.config !== config) token.current = { config, key: crypto.randomUUID() }
    try {
      const run = await api<Run>('/exam-runs', {
        method: 'POST',
        body: {
          paperId: paper.id,
          version: paper.version,
          mode,
          parts: picked,
          clientKey: token.current.key,
        },
      })
      nav(roomUrl(run.id, run.questions[0]?.skill))
    } catch (e) {
      report((e as Error).message)
      wait(false)
    }
  }
  return (
    <>
      <Link className="ex-link" to={back}>
        <ArrowLeft />
        Xem bộ đề
      </Link>
      <h1>{paper.title}</h1>
      <Summary paper={paper} />
      <div className="ex-config">
        <section className="ex-card">
          <div className="ex-heading">
            <h2>Cấu trúc đề</h2>
            <button
              className="ex-link"
              disabled={busy}
              onClick={() => setPicked(all ? [] : paper.parts.map((p) => p.code))}
            >
              {all ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </button>
          </div>
          {paper.parts.map((p) => (
            <label className="ex-line" key={p.code}>
              <input
                type="checkbox"
                disabled={busy}
                checked={picked.includes(p.code)}
                onChange={(e) =>
                  setPicked(e.target.checked ? [...picked, p.code] : picked.filter((x) => x !== p.code))
                }
              />
              <span className={'ex-icon ' + p.skill}>
                {p.skill === 'LISTENING' ? <Headphones /> : <BookOpen />}
              </span>
              <div>
                <strong>
                  {p.code.replace(/^P(\d+)/, 'Part $1')} · {p.title}
                </strong>
                <small>
                  {p.skill === 'LISTENING' ? 'Listening' : 'Reading'} · {Math.ceil(p.durationSec / 60)} phút
                </small>
              </div>
              <b>{p.count} câu</b>
            </label>
          ))}
          {audio && (
            <div className="ex-check">
              <strong>
                <Volume2 />
                Kiểm tra âm thanh
              </strong>
              <audio
                controls
                preload="metadata"
                aria-label="Kiểm tra âm thanh"
                src="/assets/exam/check.wav"
                onError={() => setAudioError(true)}
              />
              {audioError && <p role="alert">Chưa tải được âm thanh. Kiểm tra kết nối trước khi làm bài.</p>}
            </div>
          )}
        </section>
        <section className="ex-card ex-options">
          <h2>Chế độ làm bài</h2>
          {['MOCK', 'PRACTICE'].map((m) => (
            <label key={m}>
              <input
                type="radio"
                name="mode"
                disabled={busy}
                checked={mode === m}
                onChange={() => setMode(m)}
              />
              <span>
                <strong>{modeName(m)}</strong>
                <small>
                  {m === 'MOCK'
                    ? 'Đồng hồ chạy liên tục, kể cả khi bạn đóng trang.'
                    : 'Có thể tạm dừng và tiếp tục trên thiết bị khác.'}
                </small>
              </span>
            </label>
          ))}
          <p>Đáp án và lời giải sẽ mở sau khi nộp bài.</p>
          <div className="ex-total" aria-live="polite">
            <span>
              Đã chọn {picked.length} / {paper.parts.length} phần
            </span>
            <strong>
              {count} câu · {Math.ceil(seconds / 60)} phút
            </strong>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="ex-btn" disabled={busy || !count || locked} onClick={start}>
            <Play />
            {locked ? 'Cần quyền Plus' : busy ? 'Đang tạo lượt thi…' : 'Bắt đầu làm bài'}
          </button>
        </section>
      </div>
    </>
  )
}
function SetList({ sets, detail }: { sets: SetInfo[]; detail: boolean }) {
  return (
    <>
      {sets.map((set) => {
        const root = '/exams/' + set.family.toLowerCase()
        const url = root + '/sets/' + set.slug.replace(/^(toeic|ielts)-/, '')
        return (
          <section className="ex-sets" key={set.slug}>
            {detail && (
              <Link className="ex-link" to={root}>
                <ArrowLeft />
                Kho đề {set.family}
              </Link>
            )}
            <div className="ex-cover">
              <div>
                <span className="ex-kicker">{set.provider} · Đề rút gọn</span>
                <h2>{set.title}</h2>
                <p>
                  {set.papers.length} đề · {set.papers.reduce((n, p) => n + p.attempts, 0)} lượt làm · Nghe và
                  Đọc
                </p>
                {!detail && (
                  <Link className="ex-btn" to={url}>
                    Xem bộ đề <ArrowRight />
                  </Link>
                )}
              </div>
              <div className="ex-art" aria-hidden="true">
                <div>
                  <FileCheck2 />
                </div>
                <Headphones />
              </div>
            </div>
            <>
              <div className="ex-quick">
                <h2>{detail ? 'Danh sách đề' : 'Làm bài nhanh'}</h2>
              </div>
              <div className="ex-grid">
                {(detail ? set.papers : set.papers.slice(0, 2)).map((p) => (
                  <article key={p.id} className="ex-card ex-paper">
                    <div className="ex-heading">
                      <span className="ex-badge">
                        {p.tier === 'FREE' ? (
                          <>
                            <CheckCircle2 /> Miễn phí
                          </>
                        ) : (
                          <>
                            <LockKeyhole /> Plus
                          </>
                        )}
                      </span>
                      <small>{p.attempts} lượt làm</small>
                    </div>
                    <h3>{p.title}</h3>
                    <Summary paper={p} />
                    <Link className="ex-link" to={root + '/' + p.route}>
                      {detail ? 'Chọn phần thi' : 'Xem cấu trúc'} <ArrowRight />
                    </Link>
                  </article>
                ))}
              </div>
            </>
          </section>
        )
      })}
    </>
  )
}

export default function Exams() {
  const { pathname } = useLocation()
  const [, , family, ...tail] = pathname.split('/')
  const key = family?.toUpperCase()
  const route = tail.join('/')
  const detail = route.startsWith('sets/')
  const catalog = useExamData<SetInfo[]>('/exam-sets?family=' + key)
  if (!['TOEIC', 'IELTS'].includes(key)) return <Navigate to="/exams/toeic" replace />
  if (!catalog.data) return <ExamState error={catalog.error} retry={catalog.refetch} />
  const sets = catalog.data.filter(
    (s) => !detail || s.slug === route.slice(5) || s.slug === family + '-' + route.slice(5),
  )
  const parent = sets.find((s) => s.papers.some((p) => p.route === route))
  const paper = parent?.papers.find((p) => p.route === route)
  return (
    <div className="ex-page">
      {paper && parent ? (
        <Configure
          key={paper.id}
          paper={paper}
          back={'/exams/' + family + '/sets/' + parent.slug.replace(/^(toeic|ielts)-/, '')}
        />
      ) : (route && !detail) || !sets.length ? (
        <Link to={'/exams/' + family}>Quay lại kho đề</Link>
      ) : (
        <>
          {!detail && (
            <div className="ex-heading">
              <h1>Kho đề thi</h1>
              <nav aria-label="Kỳ thi">
                {['toeic', 'ielts'].map((v) => (
                  <Link key={v} aria-current={v === family ? 'page' : undefined} to={'/exams/' + v}>
                    {v.toUpperCase()}
                  </Link>
                ))}
              </nav>
            </div>
          )}
          <SetList sets={sets} detail={detail} />
          <Attempts family={key} />
          {!detail && (
            <section className="ex-info">
              <h2>Trước khi làm bài</h2>
              <details>
                <summary>Chọn đề như thế nào?</summary>
                <p>
                  Mở bộ đề rồi chọn từng phần hoặc làm toàn bộ. Hãy thử âm thanh trước khi bắt đầu phần nghe.
                </p>
              </details>
              <details>
                <summary>Điểm được tính ra sao?</summary>
                <p>
                  Mỗi câu đúng được một điểm. Đây là đề tự luyện. Chỉ đề có thang đã duyệt và được làm đủ các
                  phần mới hiển thị điểm quy đổi.
                </p>
              </details>
            </section>
          )}
        </>
      )}
    </div>
  )
}
