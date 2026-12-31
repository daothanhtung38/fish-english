import { useState } from 'react'
import { CheckCircle2, RotateCcw, ArrowRight } from 'lucide-react'
import { api } from '../../api/client'
import type { Schema } from './common'

const labels: Record<string, string> = {
  CHOICE: 'Chọn đáp án',
  FILL: 'Điền từ',
  ORDER: 'Sắp xếp câu',
  ERROR: 'Tìm lỗi sai',
}
export function Quiz({ questions }: { questions: Schema['LearningQuestion'][] }) {
  const [index, go] = useState(0),
    [answer, set] = useState(''),
    [key, setKey] = useState(() => crypto.randomUUID())
  const [solved, score] = useState(questions.filter((q) => q.solved).length)
  const [receipt, show] = useState<Schema['LearningReceipt']>(),
    [busy, wait] = useState(false),
    [error, report] = useState('')
  const q = questions[index],
    ordered = q?.kind === 'ORDER',
    ids = answer ? answer.split(',') : []
  function reset(n: number) {
    go(n)
    set('')
    setKey(crypto.randomUUID())
    report('')
    show(undefined)
  }
  function change(v: string) {
    set(v)
    if (error) {
      report('')
      setKey(crypto.randomUUID())
    }
  }
  async function submit() {
    wait(true)
    try {
      const result = await api<Schema['LearningReceipt']>('/exercises/' + q.id + '/check', {
        method: 'POST',
        body: JSON.stringify({ response: answer, clientKey: key }),
      })
      score(result.solved)
      show(result)
      report('')
    } catch (e) {
      report((e as Error).message)
    } finally {
      wait(false)
    }
  }
  if (!questions.length) return null
  if (!q)
    return (
      <section className="lr-panel lr-complete">
        <CheckCircle2 />
        <h2>Đã làm hết bài</h2>
        <p>
          Bạn đã trả lời đúng {solved}/{questions.length} câu.
        </p>
        <button onClick={() => reset(0)}>Luyện lại</button>
      </section>
    )
  return (
    <section className="lr-panel lr-quiz">
      <div className="lr-row">
        <span className="lr-tag">{labels[q.kind]}</span>
        <span>
          Đã đúng {solved}/{questions.length}
        </span>
      </div>
      <progress value={index + 1} max={questions.length} aria-label="Tiến độ bài tập" />
      <small>
        Câu {index + 1} / {questions.length}
      </small>
      <h2>{q.prompt}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!busy && !receipt && answer.trim()) void submit()
        }}
      >
        {q.kind === 'FILL' ? (
          <input
            aria-label="Điền từ"
            autoComplete="off"
            disabled={busy || !!receipt}
            value={answer}
            onChange={(e) => change(e.target.value)}
            placeholder="Nhập từ còn thiếu"
            maxLength={250}
          />
        ) : (
          <>
            {ordered && (
              <div className="lr-example">
                {ids.map((id) => q.options.find((o) => o.id === id)?.label).join(' ') ||
                  'Chọn từng từ theo thứ tự'}
              </div>
            )}
            <div className={ordered ? 'lr-tools' : 'lr-options'}>
              {q.options.map((option, i) => (
                <button
                  type="button"
                  disabled={busy || !!receipt}
                  key={option.id}
                  aria-pressed={ids.includes(option.id)}
                  onClick={() =>
                    change(
                      !ordered
                        ? option.id
                        : (ids.includes(option.id)
                            ? ids.filter((id) => id !== option.id)
                            : [...ids, option.id]
                          ).join(','),
                    )
                  }
                >
                  {!ordered && <b>{String.fromCharCode(65 + i)}</b>}
                  {option.label}
                </button>
              ))}
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {!receipt && (
          <button
            className="lr-primary"
            disabled={busy || !answer.trim() || (ordered && ids.length !== q.options.length)}
          >
            {busy ? 'Đang chấm…' : 'Kiểm tra'}
          </button>
        )}
      </form>
      {receipt && (
        <>
          <div role="status" className={'lr-result ' + (receipt.correct ? '' : 'retry')}>
            <strong>{receipt.correct ? 'Chính xác!' : 'Chưa chính xác'}</strong>
            <p>{receipt.explanation}</p>
          </div>
          <div className="lr-tools">
            <button onClick={() => reset(index)}>
              <RotateCcw />
              Làm lại
            </button>
            <button className="lr-primary" onClick={() => reset(index + 1)}>
              {index === questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo'} <ArrowRight />
            </button>
          </div>
        </>
      )}
    </section>
  )
}
