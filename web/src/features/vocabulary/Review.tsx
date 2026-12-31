import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Layers, RotateCcw, X } from 'lucide-react'
import { ApiError } from '../../api/client'
import { vocabulary, type Rating, type Card } from '../../api/vocabulary'
import { useAuth } from '../auth'
import { dateLabel, useWordRefresh, useWords } from './hooks'
import { Voice } from './DictionaryPopover'

const front = '/review/cards'
const back = front + '/back'
function Next({ time }: { time: string | null }) {
  const { user } = useAuth()
  return time ? (
    <p>Thẻ tiếp theo đến hạn lúc {dateLabel(time, user!.preferences.timezone)}.</p>
  ) : (
    <p>Thêm từ vào sổ tay để bắt đầu ôn.</p>
  )
}
export function ReviewCenter() {
  const query = useWords(['queue'], vocabulary.queue)
  if (query.isPending) return <p role="status">Đang tải lịch ôn…</p>
  if (query.isError)
    return (
      <p role="alert">
        {query.error.message} <button onClick={() => void query.refetch()}>Thử lại</button>
      </p>
    )
  const { total, nextDue, items } = query.data
  return (
    <>
      <section className="lx-panel lx-review-intro">
        <div className="lx-art">
          <Layers size={26} />
        </div>
        <div>
          <h2>{total ? total + ' thẻ đến hạn' : 'Bạn đã ôn hết thẻ đến hạn'}</h2>
          {total ? (
            <p>Lượt này có {items.length} thẻ. Nhớ lại nghĩa trước khi lật từng thẻ.</p>
          ) : (
            <Next time={nextDue} />
          )}
        </div>
        <Link className="lx-btn main" to={total ? front : '/vocabulary'}>
          {total ? 'Bắt đầu ôn' : 'Khám phá bộ thẻ'}
          <ArrowRight size={17} />
        </Link>
      </section>
      {total > 0 && (
        <section className="lx-panel lx-group">
          <h2>Trong lượt ôn này</h2>
          <div className="lx-preview">
            {items.map((c) => (
              <span className="lx-tag" key={c.id}>
                {c.sense.lemma}
              </span>
            ))}
          </div>
        </section>
      )}
      <div className="lx-panel lx-group">
        <h2>Cách xếp lịch ôn</h2>
        <p>
          Chọn mức độ theo trí nhớ của bạn. Nếu chọn Khó, thẻ sẽ trở lại sau 10 phút. Thường và Dễ sẽ giãn dần
          khoảng cách giữa các lần ôn.
        </p>
      </div>
    </>
  )
}
function delay(card: Card, rating: Rating) {
  if (rating === 'HARD') return '10 phút'
  const days = card.intervalMinutes / 1440
  return Math.min(365, rating === 'NORMAL' ? Math.max(1, days * 2) : Math.max(3, days * 3)) + ' ngày'
}
const labels = { HARD: 'Khó', NORMAL: 'Thường', EASY: 'Dễ' }
type Retry = { id: string; version: number; clientKey: string; rating: Rating }
export function Flashcards() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const refresh = useWordRefresh()
  const [queue, setQueue] = useState<Card[]>()
  const [total, setTotal] = useState(0)
  const [counts, count] = useState({ HARD: 0, NORMAL: 0, EASY: 0 })
  const [next, setNext] = useState<string | null>(null)
  const [message, info] = useState('')
  const [error, report] = useState('')
  const [busy, work] = useState(false)
  const [retry, setRetry] = useState<Retry>()
  const [round, reset] = useState(0)
  const [finished, finish] = useState(false)
  const locked = useRef(false)
  const card = queue?.[0]
  const hint = card?.contexts[0]?.excerpt ?? card?.sense.examples[0]
  const face = pathname === back
  const done = counts.HARD + counts.NORMAL + counts.EASY
  useEffect(() => {
    let live = true
    void vocabulary.queue().then(
      (data) => {
        if (!live) return
        setQueue(data.items)
        setNext(data.nextDue)
        setTotal(data.total)
      },
      (e: Error) => {
        if (live) report(e.message)
      },
    )
    return () => {
      live = false
    }
  }, [round])
  function load(keep = false) {
    if (!keep) {
      count({ HARD: 0, NORMAL: 0, EASY: 0 })
      info('')
    }
    setQueue(undefined)
    report('')
    setRetry(undefined)
    finish(false)
    reset((n) => n + 1)
    navigate(front, { replace: true })
  }
  async function rate(rating: Rating) {
    if (!card || locked.current) return
    locked.current = true
    work(true)
    report('')
    info('')
    const request = retry ?? { id: card.id, version: card.version, rating, clientKey: crypto.randomUUID() }
    try {
      const { id, ...body } = request
      const result = await vocabulary.rate(id, body)
      setRetry(undefined)
      count((old) => ({ ...old, [rating]: old[rating] + 1 }))
      setNext((t) => (!t || result.dueAt < t ? result.dueAt : t))
      setQueue((old) => old?.slice(1))
      setTotal((n) => n - 1)
      navigate(front, { replace: true })
      void refresh()
    } catch (e) {
      if (e instanceof ApiError && [409, 404].includes(e.status)) {
        load(true)
        info('Lịch ôn đã thay đổi trên thiết bị khác. Đã tải lại hàng đợi.')
        void refresh()
      } else {
        if (!(e instanceof ApiError) || e.status === 0 || e.status >= 500) setRetry(request)
        report((e as Error).message)
      }
    } finally {
      work(false)
      locked.current = false
    }
  }
  const size = done + (queue?.length ?? 0)
  return (
    <section className="lx-session">
      {message && (
        <p className="lx-notice" role="status">
          {message}
        </p>
      )}
      {error && (
        <p role="alert">
          {error} {!queue && <button onClick={() => load(true)}>Thử lại</button>}
        </p>
      )}
      {!queue ? (
        !error && <p role="status">Đang chuẩn bị thẻ…</p>
      ) : finished || !card ? (
        <div className="lx-panel lx-empty lx-complete">
          <CheckCircle2 size={42} />
          <h2>
            {done ? 'Đã ôn ' + done + ' thẻ' : finished ? 'Đã kết thúc lượt ôn' : 'Không còn thẻ đến hạn'}
          </h2>
          {done > 0 && (
            <p>
              Khó {counts.HARD} · Thường {counts.NORMAL} · Dễ {counts.EASY}
            </p>
          )}
          {total > 0 ? <p>Bạn còn {total} thẻ đến hạn.</p> : <Next time={next} />}
          <div className="lx-chips">
            <Link className="lx-btn" to="/my-vocabulary">
              Mở sổ tay
            </Link>
            {total > 0 ? (
              <button className="lx-btn main" onClick={() => load()}>
                Ôn tiếp
              </button>
            ) : (
              <Link className="lx-btn main" to="/vocabulary">
                Tìm thêm từ
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="lx-row">
            <strong>
              Thẻ {done + 1} / {size} · {done} đã ôn
            </strong>
            <button className="lx-link" disabled={busy} onClick={() => finish(true)}>
              <X size={16} />
              Kết thúc
            </button>
          </div>
          <progress aria-label="Tiến độ lượt ôn" value={done} max={size} />
          <article className="lx-panel lx-flash" key={card.id}>
            <span className="lx-tag">{card.sense.partOfSpeech}</span>
            <h2 lang="en">{card.sense.lemma}</h2>
            <Voice sense={card.sense} />
            {face ? (
              <div className="lx-reveal">
                <h3>{card.sense.gloss}</h3>
                {card.sense.definition && <p>{card.sense.definition}</p>}
                {(card.sense.examples[0] || hint) && (
                  <blockquote lang="en">{card.sense.examples[0] ?? hint}</blockquote>
                )}
                <Link to={front} className="lx-link" replace>
                  <RotateCcw size={15} />
                  Thẻ ghi nhớ
                </Link>
              </div>
            ) : (
              <>
                {hint ? <blockquote lang="en">{hint}</blockquote> : <p>Bạn còn nhớ nghĩa của từ này?</p>}
                <Link to={back} className="lx-btn main" replace>
                  Xem nghĩa <ArrowRight size={17} />
                </Link>
              </>
            )}
          </article>
          {face && (
            <div className="lx-ratings">
              {(Object.keys(labels) as Rating[]).map((r) => (
                <button
                  key={r}
                  disabled={busy || Boolean(retry && retry.rating !== r)}
                  onClick={() => void rate(r)}
                >
                  <b>{retry?.rating === r ? 'Gửi lại' : labels[r]}</b>
                  <small>{delay(card, r)}</small>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
