import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  RotateCcw,
  Play,
  Bookmark,
  Layers,
  Clock3,
  Video,
  X,
  ArrowUpRight,
} from 'lucide-react'
import { catalogApi, duration } from '../../api/catalog'
import type { LessonCardData } from '../../api/catalog'
import { useAuth } from '../auth'
import { useSavedLessons } from './savedLessons'
import { useLessonCard } from './useLessonCard'
import './catalog.css'
import { Professional } from '../professional/Professional'
import { withSamples, isSample } from './sampleLessons'
import { usePhone } from '../professional/screens'

export function CatalogCard({
  lesson,
  subtitle,
  dictation,
}: {
  lesson: LessonCardData
  subtitle?: string
  dictation?: boolean
}) {
  const { href: detail, cover, preview, saved, saveProps, error } = useLessonCard(lesson)
  const href = dictation && !preview && !lesson.locked ? '/lessons/dictation/' + lesson.slug : detail
  return (
    <article className="catalog-card reference-card">
      <Link className="catalog-cover" to={href} aria-label={'Mở bài ' + lesson.title}>
        <img src={cover} alt="" loading="lazy" width={640} height={320} />
        <span className="level-chip">{lesson.cefr}</span>
        {preview && <span className="sample-tag">Mẫu</span>}
        {lesson.tier === 'PLUS' && (
          <span className="catalog-plus">
            <LockKeyhole size={11} />
            PLUS
          </span>
        )}
        <span className="time-chip">
          <Play size={12} />
          {duration(lesson.durationMs)}
        </span>
      </Link>
      <div className="catalog-card-body">
        <div className="catalog-title-line">
          <Link to={href}>
            <h3>{lesson.title}</h3>
          </Link>
          <button type="button" className={'save-lesson ' + (saved ? 'saved' : '')} {...saveProps}>
            <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <p title={subtitle || lesson.summary}>{subtitle || lesson.summary}</p>
        {error && (
          <small className="bookmark-error" role="alert">
            {error}
          </small>
        )}
      </div>
    </article>
  )
}

export function Library({ mode }: { mode?: 'dictation' | 'shadowing' }) {
  const { user } = useAuth(),
    { topic: pathTopic } = useParams(),
    nav = useNavigate()
  const phone = usePhone()
  const staff = user?.roles.some((role) => role === 'ADMIN' || role === 'EDITOR')
  const { ids: savedIds } = useSavedLessons()
  const [params, setParams] = useSearchParams(),
    q = params.get('q') || ''
  const [search, setSearch] = useState(q),
    [showFilters, setShowFilters] = useState(false)
  useEffect(() => setSearch(q), [q])
  const page = Math.max(1, Math.min(10000, Math.floor(Number(params.get('page')) || 1)))
  const topic = pathTopic || params.get('topic') || '',
    savedOnly = params.get('saved') === '1'
  const savedEmpty = savedOnly && !savedIds.length
  const filters = new URLSearchParams({
    q,
    topic,
    mode: mode || params.get('mode') || '',
    level: params.get('level') || '',
    tag: params.get('tag') || '',
    tier: params.get('tier') || '',
    sort: params.get('sort') || 'newest',
    cursor: String((page - 1) * 12),
    limit: '12',
    duration: params.get('duration') || '',
    ids: savedOnly ? savedIds.join(',') : '',
  })
  const topics = useQuery({ queryKey: ['catalog', 'topics'], queryFn: catalogApi.topics })
  const tags = useQuery({ queryKey: ['catalog', 'tags'], queryFn: catalogApi.tags })
  const result = useQuery({
    queryKey: ['catalog', 'lessons', filters.toString()],
    queryFn: ({ signal }) => catalogApi.lessons(filters, signal),
    enabled: !savedEmpty,
  })
  const data = savedEmpty
    ? { items: [], total: 0, hasMore: false, nextCursor: null }
    : withSamples(result.data, filters)
  const loading = !savedEmpty && result.isPending,
    failed = !savedEmpty && result.isError
  const selected = topics.data?.find((item) => item.slug === topic)
  const base = mode === 'dictation' ? '/dictation' : mode === 'shadowing' ? '/shadowing' : '/topics'
  function filter(key: string, value: string) {
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next)
  }
  function changePage(next: number) {
    const query = new URLSearchParams(window.location.search)
    if (next > 1) query.set('page', String(next))
    else query.delete('page')
    setParams(query)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function reset() {
    setSearch('')
    if (pathTopic) nav(base)
    else setParams({})
  }
  function changeTopic(value: string) {
    if (!pathTopic) {
      filter('topic', value)
      return
    }
    const next = new URLSearchParams(window.location.search)
    next.delete('page')
    nav((value ? '/topics/' + value : '/topics') + '?' + next.toString())
  }
  const extraCount =
    ['tag', 'tier', ...(!mode ? ['mode'] : [])].filter((key) => params.has(key)).length + Number(!!topic)
  return (
    <div className="library-page" data-screen={pathTopic === 'daily' ? 'topic' : undefined}>
      {phone && !mode && !pathTopic && !params.size && <Professional id="mobExplore" />}
      <div className="page-heading library-heading">
        <div>
          <h1>
            {selected?.title ||
              (mode === 'dictation'
                ? 'Nghe chép chính tả'
                : mode === 'shadowing'
                  ? 'Shadowing'
                  : 'Khám phá bài học')}
          </h1>
          <p className="muted">
            {mode === 'dictation'
              ? 'Nghe từng câu, gõ lại và xem ngay những từ bạn còn bỏ sót.'
              : mode === 'shadowing'
                ? 'Bắt chước ngữ điệu của người bản xứ và nghe lại giọng của bạn.'
                : 'Học qua các đoạn hội thoại, phim ngắn và podcast.'}
          </p>
        </div>
        {staff ? (
          <Link className="btn primary create-video" to="/editor/lessons/new?source=video">
            <Video size={17} />
            Tạo bài từ video
          </Link>
        ) : (
          <Link className="btn primary create-video" to="?dialog=import">
            <Video size={17} />
            Tạo bài từ video
          </Link>
        )}
      </div>
      <form
        className="library-toolbar"
        onSubmit={(event) => {
          event.preventDefault()
          filter('q', search.trim())
        }}
      >
        <div className="library-search">
          <Search size={19} />
          <input
            aria-label="Tìm bài học"
            placeholder="Tìm chủ đề, bài học hoặc từ khóa..."
            value={search}
            maxLength={100}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" aria-label="Tìm kiếm">
            <Search size={17} />
          </button>
        </div>
        <label className="toolbar-select">
          <Layers size={19} />
          <select
            aria-label="Trình độ"
            value={params.get('level') || ''}
            onChange={(event) => filter('level', event.target.value)}
          >
            <option value="">Trình độ A1 – C2</option>
            {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </label>
        <label className="toolbar-select duration-select">
          <Clock3 size={19} />
          <select
            aria-label="Thời lượng"
            value={params.get('duration') || ''}
            onChange={(event) => filter('duration', event.target.value)}
          >
            <option value="">Thời lượng</option>
            <option value="under-5">Dưới 5 phút</option>
            <option value="5-10">5 – 10 phút</option>
            <option value="over-10">Từ 10 phút</option>
          </select>
        </label>
        <button
          type="button"
          className={'filter-trigger ' + (showFilters ? 'expanded' : '')}
          aria-expanded={showFilters}
          aria-controls="library-filters"
          onClick={() => setShowFilters(!showFilters)}
        >
          <SlidersHorizontal size={19} />
          Bộ lọc{extraCount > 0 && <span>{extraCount}</span>}
        </button>
      </form>
      <section
        id="library-filters"
        className="library-filter-panel"
        hidden={!showFilters}
        aria-label="Bộ lọc nâng cao"
      >
        <div className="filter-panel-heading">
          <b>Tìm bài phù hợp với bạn</b>
          <button type="button" aria-label="Đóng bộ lọc" onClick={() => setShowFilters(false)}>
            <X size={17} />
          </button>
        </div>
        <div className="filter-fields">
          <label>
            Chủ đề
            <select aria-label="Chủ đề" value={topic} onChange={(event) => changeTopic(event.target.value)}>
              <option value="">Tất cả chủ đề</option>
              {topics.data?.map((item) => (
                <option value={item.slug} key={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quyền truy cập
            <select
              aria-label="Quyền truy cập"
              value={params.get('tier') || ''}
              onChange={(event) => filter('tier', event.target.value)}
            >
              <option value="">Tất cả bài học</option>
              <option value="FREE">Miễn phí</option>
              <option value="PLUS">Fish Plus</option>
            </select>
          </label>
          <label>
            Thẻ bài học
            <select
              aria-label="Thẻ bài học"
              value={params.get('tag') || ''}
              onChange={(event) => filter('tag', event.target.value)}
            >
              <option value="">Mọi thẻ</option>
              {tags.data?.map((item) => (
                <option value={item.slug} key={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          {!mode && (
            <label>
              Chế độ học
              <select
                aria-label="Chế độ học"
                value={params.get('mode') || ''}
                onChange={(event) => filter('mode', event.target.value)}
              >
                <option value="">Mọi chế độ</option>
                <option value="dictation">Nghe chép</option>
                <option value="shadowing">Shadowing</option>
              </select>
            </label>
          )}
        </div>
        <div className="filter-panel-footer">
          <span>
            {savedOnly
              ? 'Bài đã lưu riêng trên trình duyệt và thiết bị này.'
              : 'Kết hợp nhiều điều kiện để tìm đúng bài bạn cần.'}
          </span>
          <button onClick={reset} type="button">
            <RotateCcw size={14} />
            Đặt lại
          </button>
        </div>
      </section>
      <div className="library-shortcuts" aria-label="Chọn nhanh bài học">
        <button
          className={
            !q &&
            !topic &&
            !params.get('level') &&
            !params.get('duration') &&
            !savedOnly &&
            !params.get('tier') &&
            !params.get('tag')
              ? 'chosen'
              : ''
          }
          onClick={reset}
        >
          Tất cả
        </button>
        <button
          aria-pressed={params.get('level') === 'A1'}
          onClick={() => filter('level', params.get('level') === 'A1' ? '' : 'A1')}
        >
          Mới bắt đầu
        </button>
        <button
          aria-pressed={params.get('duration') === 'under-5'}
          onClick={() => filter('duration', params.get('duration') === 'under-5' ? '' : 'under-5')}
        >
          Dưới 5 phút
        </button>
        <button aria-pressed={q === 'IELTS'} onClick={() => filter('q', q === 'IELTS' ? '' : 'IELTS')}>
          Thi IELTS
        </button>
        <button aria-pressed={q === 'TOEIC'} onClick={() => filter('q', q === 'TOEIC' ? '' : 'TOEIC')}>
          Thi TOEIC
        </button>
        <button aria-pressed={savedOnly} onClick={() => filter('saved', savedOnly ? '' : '1')}>
          Đã lưu{savedIds.length > 0 && <small>{savedIds.length}</small>}
        </button>
      </div>
      <div className="library-results-heading">
        <h2>
          {savedOnly
            ? 'Bài học đã lưu'
            : q
              ? 'Kết quả cho “' + q + '”'
              : selected?.title || 'Dành cho trình độ của bạn'}
          <small>{data?.total ?? 0} bài học</small>
        </h2>
        <div>
          <select
            aria-label="Sắp xếp"
            value={params.get('sort') || 'newest'}
            onChange={(event) => filter('sort', event.target.value)}
          >
            <option value="newest">Mới nhất</option>
            <option value="shortest">Ngắn nhất</option>
            <option value="title">Tên A–Z</option>
          </select>
          <button onClick={() => nav('/community-lessons/channels')}>
            Xem theo kênh
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
      {savedOnly && <p className="saved-device-note">Danh sách được lưu trên trình duyệt và thiết bị này.</p>}
      {loading ? (
        <div className="catalog-grid" aria-label="Đang tải thư viện" aria-busy="true">
          {Array.from({ length: 8 }, (_, index) => (
            <div className="catalog-skeleton" key={index}>
              <i />
              <span />
              <span />
            </div>
          ))}
        </div>
      ) : failed ? (
        <div role="alert" className="catalog-empty">
          <h2>Chưa tải được thư viện</h2>
          <p>{result.error?.message}</p>
          <button className="btn primary" onClick={() => void result.refetch()}>
            Thử lại
          </button>
        </div>
      ) : data?.items.length ? (
        <div className="catalog-grid">
          {data.items.map((lesson) => (
            <CatalogCard
              key={lesson.id}
              dictation={mode === 'dictation'}
              lesson={lesson}
              subtitle={
                isSample(lesson.id)
                  ? lesson.summary
                  : topics.data?.find((item) => lesson.topicSlugs.includes(item.slug))?.title
              }
            />
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <Bookmark size={28} />
          <h2>{savedEmpty ? 'Chưa có bài học đã lưu' : 'Chưa có bài học phù hợp'}</h2>
          <p>
            {savedEmpty
              ? 'Bấm biểu tượng đánh dấu trên thẻ để lưu bài bạn muốn học sau.'
              : 'Thử một từ khóa khác hoặc thay đổi bộ lọc nhé.'}
          </p>
          <button className="btn secondary" onClick={reset}>
            <RotateCcw size={15} />
            Đặt lại bộ lọc
          </button>
          {page > 1 && (
            <button className="btn secondary" onClick={() => changePage(1)}>
              Về trang đầu
            </button>
          )}
        </div>
      )}
      <div className="library-more">
        <Link to="/community-lessons" className="btn secondary">
          Bài học cộng đồng
        </Link>
        <Link to="/community-lessons/tags">Chủ đề</Link>
        <Link to="/community-lessons/mine">Bài của tôi</Link>
      </div>
      {!loading && !failed && (page > 1 || data?.hasMore) && (
        <div className="catalog-pagination">
          <button className="btn secondary" disabled={page === 1} onClick={() => changePage(page - 1)}>
            <ChevronLeft size={15} />
            Trang trước
          </button>
          <span>Trang {page}</span>
          <button className="btn secondary" disabled={!data?.hasMore} onClick={() => changePage(page + 1)}>
            Trang sau
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
