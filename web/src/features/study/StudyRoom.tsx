import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Settings2 } from 'lucide-react'
import { studyApi, type Session, type Submission, type Lesson, type Note } from '../../api/study'
import { useAuth } from '../auth'
import { LessonPlayer, StudySettings, type Settings } from './LessonPlayer'
import { DictationInput, AnswerDiff } from './DictationInput'
import { TranscriptPanel } from './TranscriptPanel'
import { useMediaController } from './useMediaController'
import './study.css'

type Draft = { text: string; pending?: Submission }
type Drafts = Record<string, Draft>
function readDrafts(key: string): Drafts {
  try {
    return JSON.parse(sessionStorage.getItem(key) || '{}') || {}
  } catch {
    return {}
  }
}
function message(error: unknown) {
  return error instanceof Error ? error.message : 'Chưa thể thực hiện thao tác này.'
}

export default function StudyRoom() {
  const { slug = 'coffee' } = useParams()
  const { user } = useAuth()
  const actual = slug === 'coffee' ? 'coffee-with-a-friend' : slug
  return <OpenRoom key={actual} slug={actual} userId={user!.id} />
}
function OpenRoom({ slug, userId }: { slug: string; userId: string }) {
  const [key] = useState(() => crypto.randomUUID())
  const [restarted, setRestarted] = useState<Session>()
  const query = useQuery({
    queryKey: ['study', userId, slug, key],
    queryFn: async () => {
      const lesson = await studyApi.lesson(slug)
      return { lesson, session: await studyApi.open(lesson, true, key) }
    },
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
  if (query.isPending)
    return (
      <div className="ds-state" role="status">
        Đang mở phòng nghe chép…
      </div>
    )
  if (query.isError)
    return (
      <div className="ds-state" role="alert">
        <h1>Chưa mở được bài học</h1>
        <p>{query.error.message}</p>
        <button className="ds-primary" onClick={() => void query.refetch()}>
          Thử lại
        </button>
        <Link to="/dictation">Về thư viện nghe chép</Link>
      </div>
    )
  const initial = restarted ?? query.data.session
  return (
    <Practice
      key={initial.sessionId}
      initial={initial}
      published={query.data.lesson}
      userId={userId}
      restart={setRestarted}
    />
  )
}

function Practice({
  initial,
  published,
  userId,
  restart,
}: {
  initial: Session
  published: Lesson
  userId: string
  restart: (s: Session) => void
}) {
  const [room, setRoom] = useState(initial)
  const { lesson, sessionId } = room
  const cues = lesson.segments
  const draftKey = 'fish:dictation:' + userId + ':' + sessionId
  const [drafts, setDrafts] = useState<Drafts>(() => readDrafts(draftKey))
  const [selected, select] = useState(() => {
    const pending = cues.findIndex((c) => drafts[c.id]?.pending)
    return pending < 0 ? initial.cursor - 1 : pending
  })
  const [settings, update] = useState<Settings>({ speed: 1, mode: 'sentence', translation: true })
  const [showSettings, setShowSettings] = useState(false)
  const [summary, setSummary] = useState(
    () => location.pathname.endsWith('/result') && initial.done === initial.total,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [restartKey] = useState(() => crypto.randomUUID())
  const player = useMediaController(cues, selected, select, settings.speed, settings.mode)
  const cue = cues[selected]
  const id = cue.id
  const draft = drafts[id]
  const score = room.scores.find((s) => s.segmentId === id)
  const hints = room.hints.filter((h) => h.segmentId === id)
  const result = draft || hints.length ? undefined : score?.latest
  const complete = room.done === room.total
  const started = useRef(Date.now())
  useEffect(() => {
    started.current = Date.now()
  }, [id])
  useEffect(() => {
    try {
      localStorage.setItem('fish:last-study:' + userId, sessionId)
    } catch {
      /* Storage is optional. */
    }
  }, [sessionId, userId])

  function store(next: Draft | undefined) {
    const values = { ...drafts }
    if (next) values[id] = next
    else delete values[id]
    setDrafts(values)
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(values))
    } catch {
      /* Keep the in-memory draft. */
    }
  }
  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  function reveal(index: number) {
    void run(async () => {
      const hint = await studyApi.hint(sessionId, { segmentId: id, index })
      setRoom((prev) => ({ ...prev, hints: [...prev.hints, hint] }))
    })
  }
  function save(note: Note) {
    return run(async () => {
      const saved = await studyApi.note(sessionId, note)
      setRoom((prev) => ({
        ...prev,
        notes: [...prev.notes.filter((n) => n.segmentId !== note.segmentId), saved],
      }))
    })
  }
  function submit() {
    if (!draft?.text.trim() || busy) return
    player.pause()
    // Persist the full payload before dispatch. A lost response must replay the same key and duration.
    const pending = draft.pending ?? {
      segmentId: id,
      answer: draft.text,
      clientKey: crypto.randomUUID(),
      durationMs: Math.min(86400000, Math.max(0, Date.now() - started.current)),
      revealedIndices: hints.map((h) => h.index),
    }
    store({ ...draft, pending })
    void run(async () => {
      const latest = await studyApi.submit(sessionId, pending)
      // A second device may have answered another cue or a retry may return a past snapshot.
      if (draft.pending || latest.done !== room.scores.length + (score ? 0 : 1)) {
        const fresh = await studyApi.session(sessionId)
        setRoom((prev) => ({ ...fresh, lesson: prev.lesson }))
        store(undefined)
        return
      }
      const updated = {
        segmentId: id,
        latest,
        first: score?.first ?? latest.score,
        best: Math.max(score?.best ?? 0, latest.score),
        count: (score?.count ?? 0) + (score?.latest.id === latest.id ? 0 : 1),
      }
      setRoom((prev) => ({
        ...prev,
        done: Math.max(prev.done, latest.done),
        progressPct: Math.max(prev.progressPct, latest.progressPct),
        hints: prev.hints.filter((h) => h.segmentId !== id),
        scores: [...prev.scores.filter((s) => s.segmentId !== id), updated],
      }))
      store(undefined)
    })
  }
  function edit(text: string) {
    setError('')
    store({ text })
  }
  function redo() {
    edit('')
    started.current = Date.now()
    player.replay()
  }
  function next() {
    if (complete) {
      player.pause()
      setSummary(true)
      window.scrollTo(0, 0)
      return
    }
    for (let offset = 1; offset <= cues.length; offset++) {
      const index = (selected + offset) % cues.length
      if (!room.scores.some((s) => s.segmentId === cues[index].id)) {
        player.choose(index, true)
        break
      }
    }
  }
  function startAgain() {
    void run(async () => {
      const fresh = await studyApi.open(published, false, restartKey)
      restart(fresh)
    })
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.repeat || e.isComposing || summary || showSettings || busy) return
      const ctrl = e.ctrlKey || e.metaKey
      if (e.altKey && e.code === 'KeyP') player.toggle()
      else if (ctrl && e.key === 'Enter') player.replay()
      else if (ctrl && e.key === 'ArrowLeft') player.choose(selected - 1, true)
      else if (ctrl && e.key === 'ArrowRight') player.choose(selected + 1, true)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [busy, selected, player, summary, showSettings])

  return (
    <div className="ds-room">
      <Link to="/dictation" className="ds-back">
        <ArrowLeft size={16} /> Nghe chép chính tả
      </Link>
      <header className="ds-heading">
        <div>
          <h1>{lesson.title}</h1>
          <div>
            <b>{lesson.cefr}</b> {summary ? room.total + ' câu' : 'Câu ' + cue.seq + ' / ' + room.total}
            {lesson.revisionId !== published.revisionId && <span> · Phiên bản đã lưu</span>}
          </div>
        </div>
        {!summary && (
          <button
            type="button"
            className="ds-secondary"
            aria-label="Cài đặt luyện tập"
            onClick={() => {
              player.pause()
              setShowSettings(true)
            }}
          >
            <Settings2 size={18} />
            <span>Cài đặt luyện tập</span>
          </button>
        )}
      </header>
      {error && (
        <p className="ds-error" role="alert">
          {error}
        </p>
      )}
      <div hidden={summary}>
        <div className="ds-layout">
          <section className="ds-main ds-panel" aria-label="Luyện nghe">
            <LessonPlayer
              lesson={lesson}
              selected={selected}
              player={player}
              settings={settings}
              update={update}
            />
            {result ? (
              <AnswerDiff
                result={result}
                translation={settings.translation}
                redo={redo}
                next={next}
                complete={complete}
              />
            ) : (
              <DictationInput
                cue={cue}
                hints={hints}
                answer={draft?.text ?? ''}
                busy={busy}
                pending={!!draft?.pending}
                edit={edit}
                reveal={reveal}
                submit={submit}
              />
            )}
          </section>
          <TranscriptPanel
            room={room}
            selected={selected}
            active={player.active}
            choose={(i) => player.choose(i, true)}
            translation={settings.translation}
            save={save}
            busy={busy}
          />
        </div>
      </div>
      {summary && (
        <Results
          room={room}
          busy={busy}
          again={startAgain}
          review={(index) => {
            setSummary(false)
            player.choose(index)
          }}
        />
      )}
      {showSettings && (
        <StudySettings settings={settings} update={update} close={() => setShowSettings(false)} />
      )}
    </div>
  )
}

function Results({
  room,
  review,
  again,
  busy,
}: {
  room: Session
  review: (i: number) => void
  again: () => void
  busy: boolean
}) {
  const { scores, lesson, total } = room
  const mean = (key: 'first' | 'best') =>
    Math.round(scores.reduce((sum, s) => sum + s[key], 0) / scores.length)
  return (
    <section className="ds-panel ds-results">
      <CheckCircle2 size={40} />
      <h2>Bạn đã hoàn thành bài học!</h2>
      <div className="ds-stats">
        <div>
          <b>{mean('first')}%</b>Điểm lần đầu
        </div>
        <div>
          <b>{mean('best')}%</b>Điểm tốt nhất
        </div>
        <div>
          <b>
            {scores.filter((s) => s.latest.score === 100).length}/{total}
          </b>
          Câu đúng lần cuối
        </div>
      </div>
      {lesson.segments.map((c, i) => {
        const s = scores.find((s) => s.segmentId === c.id)!
        return (
          <button type="button" key={c.id} onClick={() => review(i)}>
            <span>Câu {c.seq}</span>
            <strong>{s.latest.reference}</strong>
            <span>{s.count} lần</span>
            <b>{s.latest.score}%</b>
            <ArrowRight size={16} />
          </button>
        )
      })}
      <div className="ds-actions">
        <button type="button" className="ds-secondary" onClick={again} disabled={busy}>
          <RotateCcw size={16} /> Làm lại bài
        </button>
        <Link className="ds-primary" to="/dictation">
          Chọn bài khác <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  )
}
