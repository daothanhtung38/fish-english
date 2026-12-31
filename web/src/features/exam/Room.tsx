import { useState, useRef, useEffect } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Timer,
  Headphones,
  Flag,
  Check,
  Pause,
  Play,
  Send,
  LayoutGrid,
  CloudCheck,
} from 'lucide-react'
import { Brand } from '../../shared/Brand'
import { clock, label, letter, modeName, roomUrl, type Question } from './data'
import { useRun } from './useRun'
import './exam.css'

export function Stimulus({ q }: { q: Question }) {
  const [failed, setFailed] = useState(false)
  return (
    <section className="ex-card ex-material">
      <h2>
        {q.audio ? <Headphones /> : <BookOpen />}
        {label(q.skill)} · {q.part}
      </h2>
      {q.audio && (
        <audio
          controls
          src={q.audio}
          preload="metadata"
          aria-label="Nghe đề bài"
          onError={() => setFailed(true)}
        />
      )}
      {failed && (
        <p role="alert">
          Không tải được đoạn nghe.{' '}
          <button className="ex-link" onClick={() => window.location.reload()}>
            Tải lại
          </button>
        </p>
      )}
      {q.photo && <img src={q.photo} alt="Ảnh minh họa cho câu hỏi mô tả tranh" />}
      {q.passage && <p lang="en">{q.passage}</p>}
    </section>
  )
}
function Confirm({
  cancel,
  submit,
  left,
  flags,
  busy,
}: {
  cancel: () => void
  submit: () => void
  left: number
  flags: number
  busy: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="ex-confirm-title" className="ex-confirm" onCancel={cancel}>
      <h2 id="ex-confirm-title">Xác nhận nộp bài</h2>
      <p>
        {left ? 'Còn ' + left + ' câu chưa trả lời.' : 'Bạn đã trả lời tất cả các câu.'} Có {flags} câu đang
        đánh dấu.
      </p>
      <p>Sau khi nộp, bạn có thể xem lời giải và không thể sửa đáp án.</p>
      <div>
        <button className="ex-btn light" disabled={busy} onClick={cancel}>
          Quay lại
        </button>
        <button disabled={busy} className="ex-btn" onClick={submit}>
          Xác nhận nộp
        </button>
      </div>
    </dialog>
  )
}
function Working({ id }: { id: string }) {
  const nav = useNavigate()
  const { run, questions, position, choose, remaining, answer, act, status, busy, dirty, issue, retry } =
    useRun(id)
  const [confirm, ask] = useState(false)
  const [showMap, toggleMap] = useState(false)
  const sheet = useRef<HTMLElement>(null)
  useEffect(() => {
    if (showMap) sheet.current?.scrollIntoView({ block: 'nearest' })
  }, [showMap])
  const q = questions[position]
  const count = questions.filter((item) => item.answer.value.trim()).length
  const flags = questions.filter((item) => item.answer.flagged)
  const change = (n: number) => {
    if (n < 0 || n >= questions.length) return
    choose(n)
    if (q.skill !== questions[n].skill) nav(roomUrl(id, questions[n].skill), { replace: true })
    toggleMap(false)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    if (issue || status.startsWith('Mất') || remaining === 0) ask(false)
  }, [issue, status, remaining])
  const back = '/exams/' + (run?.family.toLowerCase() || 'toeic')
  const warning = issue && (
    <div role="alert" className="ex-alert">
      {issue}{' '}
      <button className="ex-link" onClick={retry}>
        Dùng bản máy chủ
      </button>
    </div>
  )
  if (!run)
    return (
      <main className="ex-state">
        {warning || status}{' '}
        <Link className="ex-link" to={back}>
          Kho đề
        </Link>
      </main>
    )
  if (run.status === 'PAUSED')
    return (
      <main className="ex-room">
        <section className="ex-card ex-pause">
          <Pause />
          <h1>Bài thi đang tạm dừng</h1>
          <p>
            {run.title} · Còn {clock(remaining)}
          </p>
          {warning}
          <button className="ex-btn" disabled={busy} onClick={() => act('resume')}>
            <Play />
            Tiếp tục làm bài
          </button>
          <Link className="ex-link" to={back}>
            Về kho đề
          </Link>
        </section>
      </main>
    )
  if (!q) return <p className="ex-state">Đang tải câu hỏi…</p>
  const locked = busy || !!issue || remaining <= 0
  return (
    <main className="ex-room">
      <header className="ex-top">
        <Brand to={back} />
        <div>
          <strong>{run.title}</strong>
          <small>
            {modeName(run.mode)} · {count}/{questions.length} câu
          </small>
        </div>
        <strong className={'ex-clock' + (remaining < 60000 ? ' urgent' : '')}>
          <Timer />
          {clock(remaining)}
        </strong>
        {run.mode === 'PRACTICE' && (
          <button
            className="ex-btn light"
            disabled={locked || dirty}
            onClick={() => act('pause')}
            aria-label="Tạm dừng"
          >
            <Pause />
            <span>Tạm dừng</span>
          </button>
        )}
        <button className="ex-btn" disabled={locked || dirty} onClick={() => ask(true)}>
          <Send />
          Nộp bài
        </button>
      </header>
      <progress max={questions.length} value={count} aria-label="Số câu đã trả lời" />
      <div className="ex-work">
        <div className="ex-heading">
          <span>
            <b>{q.part}</b> · Câu {position + 1} / {questions.length}
          </span>
          <span role="status" aria-live="polite">
            <CloudCheck />
            {remaining === 0 ? 'Hết giờ · Đang nhận kết quả…' : status}
          </span>
        </div>
        {warning}
        <div className="ex-panes">
          <Stimulus q={q} key={q.groupId} />
          <section className="ex-card ex-question">
            <div className="ex-heading">
              <span className="ex-kicker">Câu {position + 1}</span>
              <button
                className="ex-link"
                disabled={locked}
                aria-pressed={q.answer.flagged}
                onClick={() => answer({ flagged: !q.answer.flagged })}
              >
                <Flag />
                {q.answer.flagged ? 'Bỏ đánh dấu' : 'Đánh dấu'}
              </button>
            </div>
            <h2 lang="en">{q.prompt}</h2>
            <fieldset key={q.id} disabled={locked} aria-label={'Câu ' + (position + 1)}>
              {q.options.map((opt, i) => (
                <label key={i}>
                  <input
                    type="radio"
                    name={q.id}
                    checked={q.answer.value === letter(i)}
                    onChange={() => answer({ value: letter(i) })}
                  />
                  <b>{letter(i)}</b>
                  {opt !== letter(i) && <span lang="en">{opt}</span>}
                </label>
              ))}
              {!q.options.length && (
                <label className="ex-fill">
                  Điền đáp án · Tối đa {q.wordLimit} từ
                  <input
                    autoComplete="off"
                    maxLength={300}
                    spellCheck={false}
                    value={q.answer.value}
                    onChange={(e) => {
                      if (e.target.value.trim().split(/\s+/).length <= q.wordLimit)
                        answer({ value: e.target.value })
                    }}
                  />
                </label>
              )}
            </fieldset>
            <button
              className="ex-link"
              disabled={locked || !q.answer.value}
              onClick={() => answer({ value: '' })}
            >
              Xóa lựa chọn
            </button>
          </section>
        </div>
        <div className="ex-move">
          <button
            className="ex-btn light"
            disabled={position === 0}
            onClick={() => change(position - 1)}
            aria-label="Câu trước"
          >
            <ArrowLeft />
            <span>Câu trước</span>
          </button>
          <button className="ex-link" aria-expanded={showMap} onClick={() => toggleMap(!showMap)}>
            <LayoutGrid />
            {count}/{questions.length} câu
          </button>
          {position < questions.length - 1 ? (
            <button className="ex-btn" onClick={() => change(position + 1)} aria-label="Câu tiếp">
              <span>Câu tiếp</span>
              <ArrowRight />
            </button>
          ) : (
            <button className="ex-btn" disabled={locked || dirty} onClick={() => ask(true)}>
              Nộp bài
            </button>
          )}
        </div>
        <section ref={sheet} className={'ex-card ex-sheet' + (showMap ? ' open' : '')}>
          <div className="ex-heading">
            <h2>Phiếu trả lời</h2>
            <small>
              {questions.length - count} chưa trả lời · {flags.length} đánh dấu
            </small>
          </div>
          <div>
            {questions.map((v, i) => (
              <button
                key={v.id}
                className={v.answer.value.trim() ? 'filled' : ''}
                aria-current={i === position ? 'step' : undefined}
                aria-label={
                  'Câu ' +
                  (i + 1) +
                  (v.answer.value.trim() ? ', đã trả lời' : '') +
                  (v.answer.flagged ? ', đánh dấu' : '')
                }
                onClick={() => change(i)}
              >
                {i + 1}
                {v.answer.flagged ? <Flag /> : v.answer.value.trim() && <Check />}
              </button>
            ))}
          </div>
        </section>
      </div>
      {confirm && (
        <Confirm
          busy={locked || dirty}
          cancel={() => ask(false)}
          submit={() => act('submit')}
          left={questions.length - count}
          flags={flags.length}
        />
      )}
    </main>
  )
}
export default function Room() {
  const id = new URLSearchParams(useLocation().search).get('run')
  return id && /^[0-9a-f-]{36}$/i.test(id) ? (
    <Working key={id} id={id} />
  ) : (
    <Navigate to="/exams/toeic" replace />
  )
}
