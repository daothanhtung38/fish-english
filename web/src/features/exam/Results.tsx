import { Link, Navigate, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Headphones, CheckCircle2, XCircle } from 'lucide-react'
import { ExamState, useExamData, resultUrl, label, modeName, type Question, type Result } from './data'
import { Stimulus } from './Room'
import './exam.css'
function display(q: Question, value: string) {
  if (!value.trim()) return 'Bỏ trống'
  if (!q.options.length) return value.split('|').join(' / ')
  const text = q.options[value.charCodeAt(0) - 65]
  return text === value ? value : value + ' · ' + text
}
export default function Results() {
  const { pathname, search } = useLocation()
  const params = new URLSearchParams(search)
  const id = params.get('run') || ''
  const review = pathname.endsWith('/review')
  const {
    data: r,
    error,
    refetch,
  } = useExamData<Result>(/^[0-9a-f-]{36}$/i.test(id) ? '/exam-runs/' + id + '/result' : '')
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return <Navigate to="/exams/toeic" replace />
  if (!r)
    return (
      <div className="ex-page">
        <Link to="/exams/toeic" className="ex-link">
          Kho đề
        </Link>
        <ExamState error={error} retry={refetch} />
      </div>
    )
  const home = '/exams/' + r.family.toLowerCase()
  const pos = Math.max(0, Math.min(r.total - 1, Number(params.get('q')) - 1 || 0)) | 0
  const item = r.solutions[pos],
    q = item.question
  const url = (i: number) => resultUrl(id, true) + '&q=' + (i + 1)
  if (review)
    return (
      <div className="ex-page">
        <Link className="ex-link" to={resultUrl(id)}>
          <ArrowLeft />
          Phân tích bài thi
        </Link>
        <h1>Đáp án và giải thích</h1>
        <div className="ex-panes">
          <Stimulus key={q.groupId} q={q} />
          <article className="ex-card ex-question">
            <div className="ex-heading">
              <strong>
                Câu {pos + 1} / {r.total}
              </strong>
              <span className={item.correct ? 'ex-right' : 'ex-wrong'}>
                {item.correct ? (
                  <>
                    <CheckCircle2 />
                    Đúng
                  </>
                ) : (
                  <>
                    <XCircle />
                    {q.answer.value.trim() ? 'Sai' : 'Bỏ trống'}
                  </>
                )}
              </span>
            </div>
            <h2 lang="en">{q.prompt}</h2>
            <p>Bạn chọn</p>
            <strong>{display(q, q.answer.value)}</strong>
            <p>Đáp án đúng</p>
            <strong className="ex-right">{display(q, item.accepted)}</strong>
            <div className="ex-explain">
              <strong>Giải thích</strong>
              <p>{item.explanation}</p>
            </div>
          </article>
        </div>
        <div className="ex-move">
          {pos > 0 ? (
            <Link className="ex-btn light" to={url(pos - 1)}>
              <ArrowLeft />
              Câu trước
            </Link>
          ) : (
            <span />
          )}
          {pos < r.total - 1 ? (
            <Link className="ex-btn" to={url(pos + 1)}>
              Câu tiếp
              <ArrowRight />
            </Link>
          ) : (
            <Link className="ex-btn" to={home}>
              Về kho đề
            </Link>
          )}
        </div>
        <div className="ex-index">
          {r.solutions.map((s, i) => (
            <Link
              key={i}
              className={s.correct ? 'ex-right' : 'ex-wrong'}
              aria-current={i === pos ? 'step' : undefined}
              to={url(i)}
            >
              {i + 1}
              {s.correct ? <CheckCircle2 /> : <XCircle />}
            </Link>
          ))}
        </div>
      </div>
    )
  const blank = r.solutions.filter((s) => !s.question.answer.value.trim()).length
  return (
    <div className="ex-page">
      <Link to={home} className="ex-link">
        <ArrowLeft />
        Kho đề {r.family}
      </Link>
      <h1>Phân tích bài thi</h1>
      <div className="ex-cover">
        <div>
          <span className="ex-kicker">
            {modeName(r.mode)} · {r.reason === 'TIMEOUT' ? 'Tự nộp khi hết giờ' : 'Đã nộp bài'}
          </span>
          <h2>{r.title}</h2>
          <p>
            {r.raw} đúng · {r.total - r.raw - blank} sai · {blank} bỏ trống
          </p>
          <Link className="ex-btn" to={url(0)}>
            Xem lời giải
            <ArrowRight />
          </Link>
        </div>
        <div className="ex-score">
          <strong>
            {r.raw} / {r.total}
          </strong>
          <span>{r.scale ? 'Điểm quy đổi ' + r.scale : 'Số câu đúng'}</span>
        </div>
      </div>
      <div className="ex-grid">
        {r.skills.map((s) => (
          <section key={s.skill} className="ex-card ex-skill">
            <div className="ex-heading">
              <h2>
                {s.skill === 'LISTENING' ? <Headphones /> : <BookOpen />}
                {label(s.skill)}
              </h2>
              <b>
                {s.raw}/{s.total} đúng
              </b>
            </div>
            <progress value={s.raw} max={s.total} aria-label={label(s.skill)} />
          </section>
        ))}
      </div>
      <h2>Kết quả từng câu</h2>
      <div className="ex-index">
        {r.solutions.map((s, i) => (
          <Link
            key={i}
            className={s.correct ? 'ex-right' : 'ex-wrong'}
            aria-label={
              'Câu ' + (i + 1) + (s.correct ? ' đúng' : s.question.answer.value ? ' sai' : ' bỏ trống')
            }
            to={url(i)}
          >
            {i + 1}
            {s.correct ? <CheckCircle2 /> : <XCircle />}
          </Link>
        ))}
      </div>
    </div>
  )
}
