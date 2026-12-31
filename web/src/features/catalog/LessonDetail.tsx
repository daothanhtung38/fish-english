import { WordLine } from '../vocabulary/DictionaryPopover'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Clock3,
  Headphones,
  Languages,
  LockKeyhole,
  Mic,
  ChevronRight,
  BookOpen,
  Pencil,
} from 'lucide-react'
import { catalogApi, duration } from '../../api/catalog'
import type { Media, Segment } from '../../api/catalog'
import { useAuth } from '../auth'

export function LearningContent({
  media,
  segments,
}: {
  media: Media
  segments: (Segment & { id?: string })[]
}) {
  const [translation, setTranslation] = useState(true),
    [mediaError, setMediaError] = useState('')
  function sourceFailed() {
    setMediaError('Chưa phát được nguồn nghe. Tệp có thể không còn khả dụng hoặc kết nối bị gián đoạn.')
  }
  return (
    <div className="lesson-content-layout">
      <section className="source-player">
        <div className="section-title">
          <h2>Nghe thử học liệu</h2>
          <span>{duration(media.durationMs)}</span>
        </div>
        {media.url ? (
          media.kind === 'video' ? (
            <video
              key={media.url}
              controls
              preload="metadata"
              src={media.url}
              onError={sourceFailed}
              onLoadedMetadata={() => setMediaError('')}
            >
              Trình duyệt chưa hỗ trợ nguồn video này.
            </video>
          ) : (
            <audio
              key={media.url}
              controls
              preload="metadata"
              src={media.url}
              onError={sourceFailed}
              onLoadedMetadata={() => setMediaError('')}
            >
              Trình duyệt chưa hỗ trợ phát audio.
            </audio>
          )
        ) : (
          <p className="muted">Chưa khai báo nguồn nghe.</p>
        )}
        {mediaError && (
          <div role="alert" className="media-error">
            <p>{mediaError}</p>
            <button
              type="button"
              className="btn secondary"
              onClick={(e) => {
                const player = e.currentTarget
                  .closest('.source-player')
                  ?.querySelector('audio,video') as HTMLMediaElement | null
                setMediaError('')
                player?.load()
              }}
            >
              Tải lại nguồn
            </button>
          </div>
        )}
        <div className="source-note">
          <BookOpen size={16} />
          <div>
            <b>Nguồn và quyền sử dụng</b>
            <p>{media.sourceNote || 'Chưa khai báo.'}</p>
          </div>
        </div>
        <div className="practice-next">
          <Headphones size={23} />
          <h3>Sẵn sàng cho một chút luyện tập?</h3>
          <p>
            Phòng nghe chép và luyện nhại sẽ được mở ở giai đoạn tiếp theo. Hiện tại bạn có thể nghe nguồn và
            đọc bản chép song ngữ.
          </p>
        </div>
      </section>
      <section className="transcript-card">
        <div className="section-title">
          <h2>Bản chép song ngữ</h2>
          <button
            aria-pressed={translation}
            className={'translation-toggle ' + (translation ? 'on' : '')}
            onClick={() => setTranslation(!translation)}
          >
            <Languages size={15} />
            {translation ? 'Ẩn bản dịch' : 'Hiện bản dịch'}
          </button>
        </div>
        {segments.length ? (
          segments.map((s, i) => (
            <div className="transcript-row" key={i}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <div>
                <small>
                  {duration(s.startMs)} – {duration(s.endMs)}
                  {s.speaker ? ' · ' + s.speaker : ''}
                </small>
                <p lang="en">{s.id ? <WordLine text={s.textEn} segmentId={s.id} /> : s.textEn}</p>
                {translation && <p className="translation">{s.translationVi || 'Chưa có bản dịch.'}</p>}
              </div>
            </div>
          ))
        ) : (
          <p className="muted">Bản nháp chưa có phụ đề.</p>
        )}
      </section>
    </div>
  )
}
export function LessonDetail() {
  const { slug } = useParams(),
    { user } = useAuth()
  const staff = user?.roles.some((r) => r === 'ADMIN' || r === 'EDITOR')
  const result = useQuery({ queryKey: ['catalog', 'detail', slug], queryFn: () => catalogApi.detail(slug!) })
  if (result.isPending)
    return (
      <div className="catalog-empty" role="status">
        Đang mở bài học…
      </div>
    )
  if (result.isError)
    return (
      <div className="catalog-empty" role="alert">
        <h1>Chưa mở được bài học</h1>
        <p>{result.error.message}</p>
        <Link className="btn secondary" to="/topics">
          <ArrowLeft size={15} />
          Về thư viện
        </Link>
      </div>
    )
  const { lesson, media, segments, topics, tags, revisionNo, lockReason } = result.data
  return (
    <>
      <nav className="lesson-breadcrumb" aria-label="Đường dẫn">
        <Link to="/topics">Khám phá</Link>
        <ChevronRight size={13} />
        <span>{lesson.title}</span>
      </nav>
      <div className="page-heading">
        <div>
          <div className="lesson-badges">
            <span>{lesson.cefr}</span>
            <span>{lesson.tier === 'PLUS' ? 'Fish Plus' : 'Miễn phí'}</span>
            <span>Phiên bản {revisionNo}</span>
          </div>
          <h1>{lesson.title}</h1>
          <p className="muted">{lesson.summary}</p>
        </div>
        {staff && (
          <Link className="btn secondary" to="/editor/lessons">
            <Pencil size={15} />
            Quản lý học liệu
          </Link>
        )}
      </div>
      <div className="detail-cover">
        <img src={lesson.coverUrl || '/assets/study.jpg'} alt="" />
        <div>
          <span>
            <Clock3 size={15} />
            {duration(lesson.durationMs)}
          </span>
          <span>{lesson.segmentCount} câu</span>
          {lesson.modes.includes('dictation') && (
            <span>
              <Headphones size={15} />
              Nghe chép
            </span>
          )}
          {lesson.modes.includes('shadowing') && (
            <span>
              <Mic size={15} />
              Shadowing
            </span>
          )}
        </div>
      </div>
      <div className="detail-taxonomy">
        {topics.map((t) => (
          <Link key={t.id} to={'/topics/' + t.slug}>
            {t.title}
          </Link>
        ))}
        {tags.map((t) => (
          <Link key={t.id} to={'/topics?tag=' + t.slug}>
            #{t.title}
          </Link>
        ))}
      </div>
      {lesson.locked ? (
        <section className="locked-lesson">
          <span className="symbol">
            <LockKeyhole size={25} />
          </span>
          <h2>Bài học dành cho Fish Plus</h2>
          <p>{lockReason}</p>
          <Link className="btn primary" to="/topics?tier=FREE">
            Khám phá bài miễn phí
          </Link>
        </section>
      ) : (
        media && (
          <>
            {(lesson.modes.includes('dictation') || lesson.modes.includes('shadowing')) && (
              <div className="practice-links">
                {lesson.modes.includes('dictation') && (
                  <Link className="btn primary" to={'/lessons/dictation/' + lesson.slug}>
                    <Headphones size={17} />
                    Nghe chép
                  </Link>
                )}
                {lesson.modes.includes('shadowing') && (
                  <Link className="btn secondary" to={'/lessons/shadowing/' + lesson.slug}>
                    <Mic size={17} />
                    Nhại giọng nói
                  </Link>
                )}
              </div>
            )}
            <LearningContent media={media} segments={segments} />
          </>
        )
      )}
    </>
  )
}
