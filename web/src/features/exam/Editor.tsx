import { useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { api } from '../../api/client'
import { type SetInfo, type Edition, useExamData, ExamState, letter } from './data'
import './exam.css'

function Draft({ initial, id }: { initial: Edition; id: string }) {
  const [doc, set] = useState(initial)
  const [part, pick] = useState(0)
  const [group, go] = useState(0)
  const [info, tell] = useState('')
  const [busy, wait] = useState(false)
  const p = doc.parts[part]
  const g = p.groups[group]
  function modify(fn: (draft: Edition, section: typeof p, block: typeof g) => void) {
    const next = structuredClone(doc)
    fn(next, next.parts[part], next.parts[part].groups[group])
    set(next)
    tell('Có thay đổi chưa xuất bản')
  }
  async function publish() {
    if (!window.confirm('Xuất bản phiên bản mới cho người học?')) return
    wait(true)
    try {
      const fresh = await api<Edition>('/editor/exam-papers/' + id, { method: 'PUT', body: doc })
      set(fresh)
      tell('Đã xuất bản phiên bản ' + fresh.version)
    } catch (e) {
      tell((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <fieldset className="ex-edit" disabled={busy}>
      <div className="ex-heading">
        <strong>Phiên bản {doc.version}</strong>
        <button className="ex-btn" onClick={publish}>
          <Save />
          Xuất bản phiên bản mới
        </button>
      </div>
      <p role="status">{info}</p>
      <div className="ex-grid">
        <label>
          Phần thi
          <select
            value={part}
            onChange={(e) => {
              pick(+e.target.value)
              go(0)
            }}
          >
            {doc.parts.map((s, i) => (
              <option key={i} value={i}>
                {s.code} · {s.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nhóm câu
          <select value={group} onChange={(e) => go(+e.target.value)}>
            {p.groups.map((s, i) => (
              <option key={i} value={i}>
                Nhóm {i + 1} · {s.questions.length} câu
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="ex-grid">
        <label>
          Tên phần
          <input value={p.title} onChange={(e) => modify((_, s) => (s.title = e.target.value))} />
        </label>
        <label>
          Thời lượng (giây)
          <input
            type="number"
            min="30"
            max="7200"
            value={p.durationSec}
            onChange={(e) => modify((_, s) => (s.durationSec = +e.target.value))}
          />
        </label>
      </div>
      <label>
        Ngữ liệu và hướng dẫn
        <textarea
          rows={4}
          value={g.passage}
          onChange={(e) => modify((_d, _p, b) => (b.passage = e.target.value))}
        />
      </label>
      {p.skill === 'LISTENING' && (
        <>
          <label>
            Tệp nghe trong /assets/exam/
            <input value={g.audio} onChange={(e) => modify((_d, _p, b) => (b.audio = e.target.value))} />
          </label>
          {/^\/assets\/exam\/[a-z0-9-]+\.wav$/.test(g.audio) && <audio controls src={g.audio} />}
        </>
      )}
      <label>
        Ảnh minh họa trong /assets/ (nếu có)
        <input value={g.photo} onChange={(e) => modify((_d, _p, b) => (b.photo = e.target.value))} />
      </label>
      {g.questions.map((q, i) => (
        <section className="ex-card" key={i}>
          <div className="ex-heading">
            <b>Câu {i + 1}</b>
            <button
              disabled={g.questions.length === 1}
              className="ex-link"
              onClick={() => modify((_d, _p, b) => b.questions.splice(i, 1))}
            >
              <Trash2 />
              Xóa câu
            </button>
          </div>
          <label>
            Nội dung câu hỏi
            <input
              value={q.prompt}
              onChange={(e) => modify((_d, _p, b) => (b.questions[i].prompt = e.target.value))}
            />
          </label>
          {q.options.length ? (
            <div className="ex-grid">
              {q.options.map((v, j) => (
                <label key={j}>
                  Phương án {letter(j)}
                  <input
                    value={v}
                    onChange={(e) => modify((_d, _p, b) => (b.questions[i].options[j] = e.target.value))}
                  />
                </label>
              ))}
            </div>
          ) : (
            <label>
              Giới hạn từ
              <input
                type="number"
                min="1"
                max="20"
                value={q.wordLimit}
                onChange={(e) => modify((_d, _p, b) => (b.questions[i].wordLimit = +e.target.value))}
              />
            </label>
          )}
          <label>
            Đáp án đúng {q.options.length ? '' : '(dùng | giữa các cách viết)'}
            {q.options.length ? (
              <select
                value={q.accepted}
                onChange={(e) => modify((_d, _p, b) => (b.questions[i].accepted = e.target.value))}
              >
                {q.options.map((_, j) => (
                  <option key={j}>{letter(j)}</option>
                ))}
              </select>
            ) : (
              <input
                value={q.accepted}
                onChange={(e) => modify((_d, _p, b) => (b.questions[i].accepted = e.target.value))}
              />
            )}
          </label>
          <label>
            Giải thích
            <textarea
              value={q.explanation}
              onChange={(e) => modify((_d, _p, b) => (b.questions[i].explanation = e.target.value))}
            />
          </label>
        </section>
      ))}
      <div className="ex-heading">
        {[true, false].map((mc) => (
          <button
            key={String(mc)}
            className="ex-link"
            onClick={() =>
              modify((_d, _p, b) =>
                b.questions.push({
                  prompt: '',
                  wordLimit: mc ? 0 : 1,
                  options: mc ? ['', '', '', ''] : [],
                  accepted: mc ? 'A' : '',
                  explanation: '',
                }),
              )
            }
          >
            <Plus />
            {mc ? 'Thêm trắc nghiệm' : 'Thêm câu điền'}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
export default function Editor() {
  const sets = useExamData<SetInfo[]>('/exam-sets')
  const papers = sets.data?.flatMap((s) => s.papers) ?? []
  const [choice, pick] = useState('')
  const id = choice || papers[0]?.id
  const edition = useExamData<Edition>(id ? '/editor/exam-papers/' + id : '')
  return (
    <div className="ex-page">
      <h1>Biên tập đề thi</h1>
      <label>
        Đề thi
        <select value={id || ''} onChange={(e) => pick(e.target.value)}>
          {papers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
      {edition.data ? (
        <Draft key={id} id={id} initial={edition.data} />
      ) : (
        <ExamState error={sets.error || edition.error} retry={sets.error ? sets.refetch : edition.refetch} />
      )}
    </div>
  )
}
