import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  Bookmark,
  BriefcaseBusiness,
  Captions,
  Coffee,
  Crown,
  Globe2,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  Pause,
  Play,
} from 'lucide-react'
import { catalogApi, duration, type LessonCardData, type Taxon } from '../../api/catalog'
import { useLessonCard } from '../catalog/useLessonCard'

const topicIcons = new Map([
  ['travel', MapPin],
  ['work', BriefcaseBusiness],
  ['daily', Coffee],
  ['study', GraduationCap],
])

// Decorative waveform. Only the highlighted fraction represents playback time.
const heights = [
  4, 8, 6, 12, 19, 10, 16, 23, 14, 8, 10, 6, 4, 8, 16, 10, 12, 20, 15, 23, 12, 7, 10, 4, 6, 11, 8, 15, 12, 22,
  16, 9, 12, 6, 4, 8, 5, 11, 18, 12, 21, 15, 8, 12, 6, 5,
]
function SoundBar({ progress, offset }: { progress: number; offset: number }) {
  const id = useId()
  const bars = heights.map((_, i) => {
    const h = heights[(i + offset) % heights.length]
    return 'M' + (2 + i * 4) + ' ' + (13 - h / 2) + 'v' + h
  })
  return (
    <svg aria-hidden="true" className="shelf-wave" viewBox="0 0 184 26" preserveAspectRatio="none">
      <linearGradient id={id}>
        <stop offset={progress} stopColor="#64fff2" />
        <stop offset={progress} stopColor="white" stopOpacity=".88" />
      </linearGradient>
      <g stroke={'url(#' + id + ')'} strokeWidth="2.25" strokeLinecap="round">
        <path d={bars.join('')} />
        <path d={bars.slice(0, bars.length / 2).join('')} transform="scale(2 1)" />
      </g>
    </svg>
  )
}

type Playback = { lesson: LessonCardData; playing: boolean; onPlay: () => void; onPause: () => void }

function ListenPreview({ lesson, playing, onPlay, onPause }: Playback) {
  const player = useRef<HTMLAudioElement>(null)
  const [progress, setProgress] = useState(0)
  const [failed, setFailed] = useState(false)
  const detail = useQuery({
    queryKey: ['catalog', 'detail', lesson.slug],
    queryFn: () => catalogApi.detail(lesson.slug),
    enabled: playing,
    staleTime: 60_000,
    retry: false,
  })
  const src = detail.data?.lesson.locked ? undefined : detail.data?.media?.url
  useEffect(() => {
    const audio = player.current
    if (!audio || !playing || !src) return
    let cancelled = false
    audio.play().catch(() => {
      if (!cancelled) setFailed(true)
    })
    return () => {
      cancelled = true
      audio.pause()
    }
  }, [playing, src])
  const unavailable = detail.isError || (detail.isSuccess && !src)
  const buffering = playing && detail.isPending
  const Icon = buffering ? LoaderCircle : playing ? Pause : Play
  const label = playing ? 'Tạm dừng' : 'Nghe thử'
  return (
    <>
      <audio
        ref={player}
        src={src}
        preload="none"
        onTimeUpdate={({ currentTarget: audio }) => setProgress(audio.currentTime / audio.duration || 0)}
        onEnded={() => {
          setProgress(0)
          onPause()
        }}
        onError={() => setFailed(true)}
      />
      {unavailable || failed ? (
        <span className="shelf-player shelf-fallback" role="status">
          Chưa thể nghe thử · Mở bài học
        </span>
      ) : (
        <button
          type="button"
          className="shelf-player"
          aria-label={label + ' ' + lesson.title}
          title={label}
          aria-busy={buffering}
          onClick={playing ? onPause : onPlay}
        >
          <span className="shelf-play">
            <Icon size={16} fill={buffering ? 'none' : 'currentColor'} />
          </span>
          <SoundBar progress={progress} offset={lesson.slug.length * 3} />
          <span>{duration(lesson.durationMs)}</span>
        </button>
      )}
    </>
  )
}

export function HomeLessonCard({ topic, ...props }: Playback & { topic?: Taxon }) {
  const { lesson } = props
  const { href, cover, preview, saved, saveProps, error } = useLessonCard(lesson)
  const TopicIcon = topicIcons.get(topic?.slug ?? '') ?? Globe2
  const subtitle = preview ? lesson.summary : topic?.title || lesson.summary
  return (
    <article className="catalog-card shelf-card" data-level={lesson.cefr}>
      <div className="shelf-cover">
        <img src={cover} alt="" width={640} height={320} loading="lazy" />
        <div className="shelf-badges">
          <span className="level-chip">{lesson.cefr}</span>
          {lesson.tier === 'PLUS' && (
            <span className="shelf-plus">
              <Crown size={13} fill="currentColor" /> Plus
            </span>
          )}
          {preview && <span>Mẫu</span>}
        </div>
        <button type="button" className="shelf-save" {...saveProps}>
          <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
        </button>
        {lesson.locked || preview ? (
          <span className="shelf-player shelf-detail">
            <span className="shelf-play">
              {lesson.locked ? <LockKeyhole size={16} /> : <BookOpen size={16} />}
            </span>
            <span>{lesson.locked ? 'Xem bài Plus' : 'Học thử'}</span>
            <span>{duration(lesson.durationMs)}</span>
          </span>
        ) : (
          <ListenPreview {...props} />
        )}
      </div>
      <div className="shelf-info">
        <h3>
          <Link to={href} aria-label={'Mở bài ' + lesson.title}>
            {lesson.title}
          </Link>
        </h3>
        <div className="shelf-meta">
          <span title={subtitle}>
            <TopicIcon size={15} />
            <span>{subtitle}</span>
          </span>
          {lesson.segmentCount > 0 && (
            <span>
              <Captions size={16} />
              {lesson.segmentCount} câu
            </span>
          )}
        </div>
        {error && (
          <small className="bookmark-error" role="alert">
            {error}
          </small>
        )}
      </div>
    </article>
  )
}
