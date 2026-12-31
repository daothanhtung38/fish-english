import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Headphones, NotebookPen, Save } from 'lucide-react'
import type { Session, Note } from '../../api/study'
import { clock } from './timing'

function timestamp(ms: number) {
  return clock(ms) + '.' + String(ms % 1000).padStart(3, '0')
}

export function TranscriptPanel({
  room,
  selected,
  active,
  choose,
  translation,
  save,
  busy,
}: {
  room: Session
  selected: number
  active: number
  choose: (i: number) => void
  translation: boolean
  save: (note: Note) => Promise<void>
  busy: boolean
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const list = useRef<HTMLDivElement>(null)
  const scores = useMemo(() => new Map(room.scores.map((s) => [s.segmentId, s])), [room.scores])
  useEffect(() => {
    const container = list.current!
    const row = container.children[selected]
    if (!row) return
    const outer = container.getBoundingClientRect()
    const inner = row.getBoundingClientRect()
    if (inner.top < outer.top) container.scrollTop += inner.top - outer.top
    else if (inner.bottom > outer.bottom) container.scrollTop += inner.bottom - outer.bottom
  }, [selected])
  const id = room.lesson.segments[selected].id
  const saved = room.notes.find((n) => n.segmentId === id)?.body ?? ''
  const body = drafts[id] ?? saved
  return (
    <aside className="ds-side ds-panel" aria-label="Bản chép">
      <div className="ds-row">
        <h2>Bản chép</h2>
        <strong>{room.progressPct}%</strong>
      </div>
      <progress value={room.done} max={room.total} aria-label="Tiến độ bài nghe" />
      <div className="ds-count">
        {room.done} / {room.total} câu {room.mode === 'shadowing' ? 'đã luyện' : 'đã nộp'}
      </div>
      <div className="ds-cues" ref={list}>
        {room.lesson.segments.map((cue, i) => {
          const score = scores.get(cue.id)
          const line = room.lines[i]
          return (
            <button
              type="button"
              key={cue.id}
              onClick={() => choose(i)}
              aria-label={'Chọn câu ' + cue.seq}
              aria-pressed={i === selected}
              aria-current={i === active ? 'time' : undefined}
            >
              <span className="ds-index">
                {i === active ? (
                  <Headphones size={16} />
                ) : score || line?.done ? (
                  <Check size={16} />
                ) : (
                  cue.seq
                )}
              </span>
              <span>
                <strong>Câu {cue.seq}</strong>{' '}
                <time>
                  {timestamp(cue.startMs)} – {timestamp(cue.endMs)}
                </time>
                {line ? (
                  <>
                    <span lang="en">{line.textEn}</span>
                    {translation && <small>{line.translationVi}</small>}
                  </>
                ) : score ? (
                  <>
                    <span lang="en">{score.latest.reference}</span>
                    {translation && <small>{score.latest.translationVi}</small>}
                  </>
                ) : (
                  <small>{selected === i ? 'Đang luyện tập' : 'Chưa nộp'}</small>
                )}
              </span>
              {score && <b>{score.latest.score}%</b>}
            </button>
          )
        })}
      </div>
      <section className="ds-note">
        <label htmlFor="ds-note">
          <NotebookPen size={17} /> Ghi chú riêng · Câu {selected + 1}
        </label>
        <textarea
          id="ds-note"
          value={body}
          disabled={busy}
          maxLength={3000}
          placeholder="Ghi lại từ hoặc cụm từ cần nhớ…"
          onChange={(e) => setDrafts({ ...drafts, [id]: e.target.value })}
        />
        <button
          className="ds-secondary"
          disabled={busy || saved === body}
          onClick={() =>
            void save({
              segmentId: id,
              body,
              version: room.notes.find((n) => n.segmentId === id)?.version ?? 0,
            })
          }
        >
          <Save size={15} /> {saved && saved === body ? 'Đã lưu' : 'Lưu ghi chú'}
        </button>
      </section>
    </aside>
  )
}
