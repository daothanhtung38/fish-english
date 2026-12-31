import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, CheckCircle2, Circle, Headphones, Mic, Route, Settings2, X } from 'lucide-react'
import { useAuth } from '../auth'
import { goals } from '../Goals'
import { usePlan, send, destinations, type Schema } from './client'
import './pilot.css'

type Step = Schema['PathStep']
const room = (lesson: Step) => '/lessons/' + lesson.mode + '/' + lesson.slug
const action = (lesson: Step) =>
  lesson.completed ? 'Học lại' : lesson.started ? 'Tiếp tục học' : 'Bắt đầu học'
export function FirstGuide() {
  const { user } = useAuth()
  const query = usePlan()
  const data = query.data
  const [error, report] = useState('')
  const [busy, setBusy] = useState(false)
  if (
    !data ||
    data.guideClosed ||
    (data.finished > 0 && data.reviewed && data.recorded && user!.emailVerified)
  )
    return null
  async function close() {
    setBusy(true)
    try {
      await send('/me/guide-completed')
      await query.refetch()
    } catch (e) {
      report((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <aside className="pilot pf-guide" aria-label="Hướng dẫn lần đầu">
      <Route size={21} aria-hidden="true" />
      <div>
        <b>Bắt đầu cùng Fish English</b>
        <p>Học một bài ngắn, thử ghi âm và lưu từ để ôn lại.</p>
      </div>
      <div className="pf-links">
        {!user!.emailVerified && <Link to="/auth/otp">Xác minh email</Link>}
        <Link to="/learning-path">
          Xem hướng dẫn <ArrowRight size={16} />
        </Link>
      </div>
      <button className="pf-icon" aria-label="Ẩn hướng dẫn" onClick={() => void close()} disabled={busy}>
        <X size={18} />
      </button>
      {error && <p role="alert">{error}</p>}
    </aside>
  )
}
export function Menu() {
  return (
    <div className="pilot pf-page">
      <h1>Tất cả tính năng</h1>
      <div className="pf-menu">
        {destinations.map(([to, label]) => (
          <Link key={to} to={to}>
            {label}
            <ArrowRight size={16} />
          </Link>
        ))}
      </div>
    </div>
  )
}
export function Journey() {
  const { user } = useAuth()
  const q = usePlan()
  if (q.isPending) return <p role="status">Đang sắp xếp lộ trình…</p>
  if (q.isError)
    return (
      <p role="alert">
        Chưa tải được lộ trình.{' '}
        <button className="btn secondary" onClick={() => void q.refetch()}>
          Thử lại
        </button>
      </p>
    )
  const data = q.data
  const lessons = data.lessons
  const current = lessons.find((l) => !l.completed)
  const complete = data.finished > 0 && !current
  const goal = goals.find((g) => g.id === data.goal)?.title
  const shadow = lessons.find((l) => l.mode === 'shadowing')
  const tasks = [
    ['Xác minh email', '/auth/otp', user!.emailVerified],
    ['Hoàn thành một bài', current ? room(current) : '/topics', data.finished > 0],
    ['Thu âm và nghe lại', shadow ? room(shadow) : '/shadowing', data.recorded],
    ['Lưu từ vào sổ tay', '/dictionary?q=like', data.saved],
    ['Ôn thẻ đầu tiên', '/review', data.reviewed],
  ] as const
  return (
    <div className="pilot pf-page">
      <div className="pf-row">
        <div>
          <h1>Lộ trình của tôi</h1>
          <p>
            {goal} · {data.cefr} · {data.minutes} phút mỗi ngày
          </p>
        </div>
        <Link className="pf-link" to="/settings">
          <Settings2 size={17} />
          Đổi mục tiêu
        </Link>
      </div>
      <div className="pf-columns">
        <section className="pf-lessons">
          {current ? (
            <div className="pf-cover">
              <img src={current.coverUrl} alt="" />
              <span>
                {current.started ? 'Học tiếp' : 'Bài tiếp theo'} · {current.cefr}
              </span>
              <h2 lang="en">{current.title}</h2>
              <p>
                {current.mode === 'shadowing' ? 'Shadowing' : 'Nghe chép'} · {current.total} câu ·{' '}
                {current.seconds} giây
              </p>
              <Link to={room(current)}>
                {action(current)} <ArrowRight size={17} />
              </Link>
            </div>
          ) : (
            <div className="pf-box">
              <h2>{complete ? 'Bạn đã hoàn thành lộ trình!' : 'Chưa có bài phù hợp'}</h2>
              <Link className="pf-link" to={complete ? '/review' : '/topics'}>
                {complete ? 'Ôn lại từ đã lưu' : 'Mở thư viện'} <ArrowRight size={16} />
              </Link>
            </div>
          )}
          <div className="pf-box">
            <div className="pf-row">
              <h2>Các bài học</h2>
              <strong>
                {data.finished} / {lessons.length} bài
              </strong>
            </div>
            <progress aria-label="Tiến độ lộ trình" max={lessons.length || 1} value={data.finished} />
            <ol className="pf-list">
              {lessons.map((lesson, index) => {
                const Icon = lesson.mode === 'dictation' ? Headphones : Mic
                return (
                  <li key={lesson.slug} aria-current={lesson === current ? 'step' : undefined}>
                    <span className="pf-index">
                      {lesson.completed ? <Check size={16} /> : String(index + 1).padStart(2, '0')}
                    </span>
                    <Link to={room(lesson)}>
                      <img src={lesson.coverUrl} alt="" loading="lazy" />
                      <div>
                        <b lang="en">{lesson.title}</b>
                        <small>
                          <Icon size={14} /> {lesson.cefr} · {lesson.topic || 'Tiếng Anh'} ·{' '}
                          {lesson.completed
                            ? 'Đã xong'
                            : lesson.started
                              ? lesson.done + '/' + lesson.total + ' câu'
                              : lesson.mode === 'shadowing'
                                ? 'Shadowing'
                                : 'Nghe chép'}
                        </small>
                      </div>
                      <ArrowRight size={18} />
                    </Link>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>
        <aside>
          <section className="pf-box">
            <h2>Những bước đầu tiên</h2>
            <p>
              Đã xong {tasks.filter(([, , done]) => done).length} / {tasks.length} bước
            </p>
            <div className="pf-checks">
              {tasks.map(([label, to, done]) => (
                <Link key={label} to={to}>
                  {done ? (
                    <CheckCircle2 size={19} aria-label="Đã xong" />
                  ) : (
                    <Circle size={19} aria-label="Chưa xong" />
                  )}
                  {label}
                  <ArrowRight size={15} />
                </Link>
              ))}
            </div>
          </section>
          <section className="pf-box pf-tips">
            <h2>Học theo nhịp của bạn</h2>
            <p>
              Bài đang học được ưu tiên trước. Các bài tiếp theo dựa trên trình độ {data.cefr} và mục tiêu{' '}
              {goal}.
            </p>
            <p>Trong Shadowing, chạm vào một từ để lưu nghĩa. Mở Ôn tập để xem lại theo lịch.</p>
            <Link className="pf-link" to="/feedbacks">
              Góp ý về lộ trình <ArrowRight size={16} />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  )
}
