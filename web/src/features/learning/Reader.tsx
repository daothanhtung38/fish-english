import { useEffect, useMemo, useState, useRef } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Languages,
  Headphones,
  BookmarkCheck,
} from 'lucide-react'
import { useMediaController } from '../study/useMediaController'
import { clock, rates } from '../study/timing'
import { cover, link, latest, useLibrary, useData, Waiting, type Schema, type Edition } from './common'
import { useBookmark } from './useBookmark'
import { Quiz } from './Quiz'
import { useAuth } from '../auth'
import { useUiStore } from '../../stores/uiStore'

export default function ReaderPage() {
  const { data, error } = useLibrary(),
    { slug } = useParams(),
    { pathname } = useLocation(),
    [query] = useSearchParams()
  if (!data) return <Waiting error={error} />
  const passive = pathname === '/shorts',
    test = pathname === '/reading'
  const queue = latest(data.editions).filter((e) => e.kind === 'PODCAST')
  const name = passive
    ? query.get('track') || queue[0]?.slug
    : test
      ? query.get('story') ||
        latest(data.editions).find((e) => e.slug === 'city-library')?.slug ||
        latest(data.editions).find((e) => e.kind === 'STORY')?.slug
      : slug
  if (!name) return <div className="learn">Chưa có bài nghe.</div>
  const edition = query.get('edition')
  const path =
    '/stories/' + encodeURIComponent(name) + (edition ? '?edition=' + encodeURIComponent(edition) : '')
  return (
    <Open key={pathname + path} path={path} all={data.editions} queue={queue} passive={passive} test={test} />
  )
}
type Context = { all: Edition[]; queue: Edition[]; passive: boolean; test: boolean }
function Open({ path, ...props }: Context & { path: string }) {
  const { data, error } = useData<Schema['ReadingDetail']>(path)
  if (!data) return <Waiting error={error} />
  return <Room data={data} {...props} />
}
function Room({ data, queue, all, passive, test }: Context & { data: Schema['ReadingDetail'] }) {
  const { work, paragraphs } = data,
    { user } = useAuth(),
    nav = useNavigate(),
    location = useLocation()
  const auto = passive && location.state?.auto === true
  const userId = user!.id
  const storedPref = useUiStore((state) => state.readerPrefs[userId])
  const setReaderPref = useUiStore((state) => state.setReaderPref)
  const preference = 'fish-reader-' + userId
  const translate = storedPref ? storedPref.translate : localStorage.getItem(preference + '-vi') !== 'off'
  const silent =
    !passive && (storedPref ? storedPref.silent : localStorage.getItem(preference + '-quiet') === 'on')
  const [rate, speed] = useState(1),
    [quiz, toggle] = useState(test)
  const initial = auto ? 0 : (work.bookmark?.positionMs ?? 0)
  const [selected, select] = useState(() =>
    Math.max(
      0,
      paragraphs.findIndex((p) => p.id === (auto ? 1 : work.bookmark?.paragraphId)),
    ),
  )
  const cues = useMemo(
    () => paragraphs.map((p) => ({ ...p, id: String(p.id), seq: p.id, speaker: '', wordLengths: [] })),
    [paragraphs],
  )
  const player = useMediaController(cues, selected, select, rate, 'continuous', initial)
  const { status, flush } = useBookmark(data, player.ms, player.playing)
  const active = useRef<HTMLButtonElement>(null)
  const isPod = work.kind === 'PODCAST',
    shelf = isPod ? '/podcasts' : '/stories'
  const editions = all.filter((e) => e.slug === work.slug)
  const next = queue[queue.findIndex((e) => e.id === work.id) + 1]
  useEffect(() => {
    if (auto && !silent) player.toggle()
  }, [])
  useEffect(() => {
    const el = active.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.top < 80 || rect.bottom > innerHeight - 100) el.scrollIntoView({ block: 'center' })
  }, [selected])
  function quiet() {
    player.pause()
    setReaderPref(userId, { translate, silent: !silent })
  }
  return (
    <div className="learn lr-reader">
      <div className="lr-row">
        <Link className="lr-back" to={shelf}>
          <ArrowLeft />
          {isPod ? 'Podcast' : 'Truyện song ngữ'}
        </Link>
        <div className="lr-tools">
          {editions.length > 1 && (
            <select
              aria-label="Ấn bản"
              value={work.id}
              onChange={(e) => nav(link(editions.find((x) => x.id === e.target.value)!))}
            >
              {editions.map((e) => (
                <option key={e.id} value={e.id}>
                  Bản {e.edition}
                  {e.withdrawn ? ' · Đã gỡ' : ''}
                </option>
              ))}
            </select>
          )}
          {!passive && (
            <button aria-pressed={silent} onClick={quiet}>
              {silent ? <Headphones /> : <BookOpen />}
              {silent ? 'Bật nghe' : 'Chỉ đọc'}
            </button>
          )}
          <button
            aria-pressed={translate}
            onClick={() => setReaderPref(userId, { translate: !translate, silent })}
          >
            <Languages />
            {translate ? 'Ẩn bản dịch' : 'Hiện bản dịch'}
          </button>
        </div>
      </div>
      <div className="lr-layout">
        <section className="lr-paper">
          <header>
            <img src={cover(work.cover)} alt="" />
            <div>
              <small>
                {passive ? 'Nghe liên tục' : test ? 'Đọc hiểu' : isPod ? 'Podcast' : 'Truyện song ngữ'} ·{' '}
                {work.cefr} · {clock(work.durationMs)}
              </small>
              <h1>{work.title}</h1>
              <span>
                Đoạn {selected + 1} / {paragraphs.length}
              </span>
            </div>
          </header>
          <audio
            ref={(el) => {
              player.ref.current = el
            }}
            muted={silent}
            onPlay={() => {
              if (silent) player.pause()
            }}
            onEnded={() => {
              if (passive && next && !silent)
                nav('/shorts?track=' + next.slug, { state: { auto: true }, replace: true })
            }}
            preload="metadata"
            src={'/api/v1/editions/' + work.id + '/audio'}
          />
          {!silent && (
            <div className="lr-player">
              <div className="lr-tools">
                <button
                  aria-label="Đoạn trước"
                  disabled={selected === 0}
                  onClick={() => player.choose(selected - 1, player.playing)}
                >
                  <SkipBack />
                </button>
                <button
                  className="lr-primary"
                  aria-label={player.playing ? 'Tạm dừng' : 'Phát'}
                  onClick={player.toggle}
                >
                  {player.playing ? <Pause /> : <Play />}
                </button>
                <button
                  aria-label="Đoạn sau"
                  disabled={selected === paragraphs.length - 1}
                  onClick={() => player.choose(selected + 1, player.playing)}
                >
                  <SkipForward />
                </button>
              </div>
              <div>
                <input
                  type="range"
                  aria-label="Vị trí nghe"
                  min={0}
                  step={1}
                  max={work.durationMs - 1}
                  value={player.ms}
                  onChange={(e) => player.scrub(+e.target.value)}
                />
                <small>
                  {clock(player.ms)} / {clock(work.durationMs)}
                </small>
              </div>
              <select aria-label="Tốc độ" value={rate} onChange={(e) => speed(+e.target.value)}>
                {rates.map((r) => (
                  <option key={r} value={r}>
                    {r}×
                  </option>
                ))}
              </select>
            </div>
          )}
          {player.error && !silent && (
            <p role="alert">
              {player.error}
              <button onClick={player.reload}>Thử lại</button>
            </p>
          )}
          <div className="lr-text">
            {paragraphs.map((p, i) => (
              <button
                key={p.id}
                ref={i === selected ? active : null}
                aria-current={i === selected ? 'true' : undefined}
                onClick={() => player.choose(i, !silent && player.playing)}
              >
                <small>{silent ? String(i + 1).padStart(2, '0') : clock(p.startMs)}</small>
                <div>
                  <span lang="en">{p.text}</span>
                  {translate && <p>{p.translation}</p>}
                </div>
              </button>
            ))}
          </div>
          <footer>
            <BookmarkCheck />
            <span role="status">{status}</span>
            {status.startsWith('Chưa') && <button onClick={() => void flush()}>Lưu lại</button>}
          </footer>
        </section>
        <aside>
          {passive ? (
            <div className="lr-panel">
              <h2>Danh sách phát</h2>
              {queue.map((e, i) => (
                <Link
                  className="lr-track"
                  to={'/shorts?track=' + e.slug}
                  key={e.id}
                  aria-current={e.id === work.id ? 'true' : undefined}
                >
                  <b>0{i + 1}</b>
                  <span>{e.title}</span>
                  <small>{clock(e.durationMs)}</small>
                </Link>
              ))}
            </div>
          ) : (
            <>
              {quiz ? (
                <Quiz questions={data.exercises} />
              ) : (
                <div className="lr-panel">
                  <h2>Luyện đọc hiểu</h2>
                  <p>Kiểm tra một chi tiết trong bài vừa đọc.</p>
                  <button className="lr-primary" onClick={() => toggle(true)}>
                    Làm bài tập
                  </button>
                </div>
              )}
              <Link className="lr-back" to={'/grammar/' + work.grammar}>
                <BookOpen />
                Ngữ pháp trong bài
              </Link>
              {isPod && (
                <Link className="lr-back" to={'/shorts?track=' + work.slug}>
                  <Headphones />
                  Nghe liên tục
                </Link>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
