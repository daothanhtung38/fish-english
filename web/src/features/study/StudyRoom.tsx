import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Settings2 } from 'lucide-react'
import {
  studyApi,
  type Session,
  type Submission,
  type Lesson,
  type Note,
  type PracticeMode,
} from '../../api/study'
import { useAuth } from '../auth'
import { LessonPlayer, StudySettings } from './LessonPlayer'
import { DictationInput, AnswerDiff } from './DictationInput'
import { TranscriptPanel } from './TranscriptPanel'
import { useMediaController } from './useMediaController'
import { ShadowPractice } from './ShadowPractice'
import { usePlayback, useStudyClock, useRefreshProgress } from './useProgress'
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
  const { pathname, search } = useLocation()
  const mode = pathname.startsWith('/lessons/shadowing/') ? 'shadowing' : 'dictation'
  const session = new URLSearchParams(search).get('session')
  return (
    <OpenRoom key={mode + actual + session} mode={mode} session={session} slug={actual} userId={user!.id} />
  )
}
function OpenRoom({
  slug,
  userId,
  mode,
  session,
}: {
  slug: string
  userId: string
  mode: PracticeMode
  session: string | null
}) {
  const [key] = useState(() => crypto.randomUUID())
  const [restarted, setRestarted] = useState<Session>()
  const query = useQuery({
    queryKey: ['study', userId, slug, mode, session, key],
    queryFn: async () => {
      const lesson = await studyApi.lesson(slug, mode)
      const room = session ? await studyApi.session(session) : await studyApi.open(lesson, true, key, mode)
      if (room.mode !== mode || room.lesson.slug !== slug)
        throw new Error('Phiên học không khớp với bài đã chọn.')
      return { lesson, session: room }
    },
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
  if (query.isPending)
    return (
      <div className="ds-state" role="status">
        Đang mở phòng học…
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
        <Link to={'/' + mode}>Về thư viện</Link>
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
  const shadow = room.mode === 'shadowing'
  const { settings, update, error: playbackError } = usePlayback(initial.playback)
  const refresh = useRefreshProgress()
  const navigate = useNavigate()
  const [voiceActive, setVoiceActive] = useState(false)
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
  const clock = useStudyClock(sessionId, userId, player.playing || voiceActive)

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
      const saved = await studyApi.saveNote(note.segmentId, note.body, note.version ?? 0)
      refresh()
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
      await studyApi.submit(sessionId, pending)
      refresh()
      const fresh = await studyApi.session(sessionId)
      setRoom((prev) => ({ ...fresh, lesson: prev.lesson }))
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
  function mark() {
    player.pause()
    void run(async () => {
      const fresh = await studyApi.shadow(sessionId, id)
      setRoom((prev) => ({ ...fresh, lesson: prev.lesson }))
      refresh()
      if (fresh.done < fresh.total) player.choose(fresh.cursor - 1)
    })
  }
  function startAgain() {
    void run(async () => {
      const fresh = await studyApi.open(published, false, restartKey, room.mode)
      refresh()
      if (new URLSearchParams(location.search).has('session')) navigate(location.pathname, { replace: true })
      else restart(fresh)
    })
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (shadow || e.repeat || e.isComposing || summary || showSettings || busy) return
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
  }, [busy, selected, player, summary, showSettings, shadow])

  return (
    <div className="ds-room" onInput={clock.onInput}>
      <Link to={'/' + room.mode} className="ds-back">
        <ArrowLeft size={16} /> {shadow ? 'Shadowing' : 'Nghe chép chính tả'}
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
      {clock.warning && (
        <p className="ds-error" role="status">
          Chưa đồng bộ được thời gian học. Hãy kiểm tra kết nối.
        </p>
      )}
      {playbackError && (
        <p className="ds-error" role="status">
          {playbackError}
        </p>
      )}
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
            {shadow ? (
              <ShadowPractice
                room={room}
                player={player}
                selected={selected}
                translate={settings.translation}
                onActive={setVoiceActive}
                mark={mark}
                restart={startAgain}
                busy={busy}
              />
            ) : result ? (
              <AnswerDiff
                pause={player.pause}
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
        <StudySettings
          shadow={shadow}
          settings={settings}
          update={update}
          close={() => setShowSettings(false)}
        />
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
