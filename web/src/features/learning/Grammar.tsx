import { useState } from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, CheckCircle2 } from 'lucide-react'
import { useData, Waiting, type Schema } from './common'
import { Quiz } from './Quiz'

export default function Grammar() {
  const { slug } = useParams()
  return <div className="learn">{slug ? <Lesson key={slug} slug={slug} /> : <Contents />}</div>
}
function Contents() {
  const { data, error } = useData<Schema['GrammarPoint'][]>('/grammar')
  const [level, pick] = useState(''),
    [exam, filter] = useState('')
  if (!data) return <Waiting error={error} />
  const total = data.reduce((n, p) => n + p.total, 0),
    done = data.reduce((n, p) => n + p.solved, 0)
  const next = data.find((p) => p.solved < p.total) ?? data[0]
  const rows = data.filter((p) => (!level || level === p.cefr) && (!exam || exam === p.examTag))
  return (
    <>
      <header className="lr-heading">
        <h1>Giáo trình ngữ pháp</h1>
        <p>Học qua ví dụ, luyện từng điểm ngữ pháp và xem giải thích ngay sau mỗi câu.</p>
      </header>
      <div className="lr-layout">
        <section>
          <div className="lr-tools">
            {['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => (
              <button key={l} aria-pressed={level === l} onClick={() => pick(l)}>
                {l || 'Tất cả'}
              </button>
            ))}
            <select aria-label="Mục tiêu" value={exam} onChange={(e) => filter(e.target.value)}>
              <option value="">Mọi mục tiêu</option>
              <option>Cơ bản</option>
              <option>TOEIC</option>
              <option>IELTS</option>
            </select>
          </div>
          <div className="lr-list">
            {rows.map((p) => (
              <Link to={'/grammar/' + p.slug} key={p.slug}>
                <strong>{p.cefr}</strong>
                <div>
                  <h3>{p.title}</h3>
                  <p>
                    {p.subtitle} · {p.examTag}
                  </p>
                </div>
                <span>{p.solved === p.total ? <CheckCircle2 /> : p.solved + '/' + p.total}</span>
                <ChevronRight />
              </Link>
            ))}
            {!rows.length && (
              <p>
                Chưa có bài phù hợp.{' '}
                <button
                  onClick={() => {
                    filter('')
                    pick('')
                  }}
                >
                  Bỏ lọc
                </button>
              </p>
            )}
          </div>
        </section>
        <aside>
          <div className="lr-panel lr-highlight">
            <BookOpen />
            <h2>Tiến độ của bạn</h2>
            <p>
              {done} / {total} câu đã đúng
            </p>
            <progress value={done} max={total} />
            <h3>{next.title}</h3>
            <p>
              {next.cefr} · {next.subtitle}
            </p>
            <Link className="lr-primary" to={'/grammar/' + next.slug}>
              {done ? 'Tiếp tục học' : 'Bắt đầu học'} <ArrowRight />
            </Link>
          </div>
          <Link className="lr-back" to="/stories">
            Học qua truyện song ngữ <ArrowRight />
          </Link>
        </aside>
      </div>
    </>
  )
}
function Lesson({ slug }: { slug: string }) {
  const { data, error } = useData<Schema['GrammarDetail']>('/grammar/' + encodeURIComponent(slug))
  const practice = useLocation().pathname.endsWith('/practice')
  if (!data) return <Waiting error={error} />
  const { point, blocks, related, exercises } = data
  return (
    <>
      <Link className="lr-back" to={practice ? '/grammar/' + slug : '/grammar'}>
        <ArrowLeft /> {practice ? 'Quay lại bài học' : 'Giáo trình ngữ pháp'}
      </Link>
      <header className="lr-heading">
        <h1>{point.title}</h1>
        <p>
          {point.cefr} · {point.subtitle}
        </p>
      </header>
      <div className="lr-layout">
        <div>
          {practice ? (
            <Quiz questions={exercises} />
          ) : (
            blocks.map((block, i) => (
              <section className="lr-panel" key={block.heading}>
                <h2>
                  {i + 1}. {block.heading}
                </h2>
                <p>{block.body}</p>
                <div lang="en" className="lr-example">
                  {block.example}
                </div>
              </section>
            ))
          )}
        </div>
        <aside>
          <div className="lr-panel">
            <h2>{practice ? 'Trong bài' : 'Kiểm tra kiến thức'}</h2>
            {practice ? (
              blocks.map((b) => <p key={b.heading}>{b.body}</p>)
            ) : (
              <>
                <p>
                  {point.solved}/{point.total} câu đã đúng
                </p>
                <Link className="lr-primary" to={'/grammar/' + slug + '/practice'}>
                  Luyện tập {point.total} câu <ArrowRight />
                </Link>
              </>
            )}
          </div>
          {related.map((p) => (
            <Link className="lr-back" key={p.slug} to={'/grammar/' + p.slug}>
              Bài liên quan · {p.title}
              <ChevronRight />
            </Link>
          ))}
        </aside>
      </div>
    </>
  )
}
