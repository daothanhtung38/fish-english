import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import {
  ArrowRight,
  Bookmark,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
} from 'lucide-react'
import { catalogApi, type CatalogPage } from '../../api/catalog'
import { HomeLessonCard } from './HomeLessonCard'
import { withSamples } from '../catalog/sampleLessons'
import { useSavedLessons } from '../catalog/savedLessons'
import { pathFor } from '../professional/screens'
import { useUiStore } from '../../stores/uiStore'

export function SkillShortcuts() {
  const open = useUiStore((state) => state.morePracticeOpen)
  const toggleOpen = useUiStore((state) => state.toggleMorePractice)
  const skills = [
    ['listen', 'Nghe chép', 'Nghe và gõ lại'],
    ['shadow', 'Shadowing', 'Nói theo mẫu'],
    ['vocab', 'Từ vựng', 'Học theo chủ đề'],
    ['notebook', 'Sổ tay', 'Từ đã lưu'],
    ['dict', 'Từ điển', 'Tra nghĩa và IPA'],
    ['progress', 'Tiến bộ', 'Nhịp học của bạn'],
  ]
  const more = [
    { id: 'flash', title: 'Ôn thẻ từ', description: 'Lật thẻ nhớ lâu' },
    { id: 'path', title: 'Lộ trình', description: 'Học theo từng bước' },
    { id: 'history', title: 'Lịch sử luyện tập', description: 'Bài bạn đã học' },
    { id: 'explore', title: 'Thư viện bài học', description: 'Khám phá chủ đề' },
    { id: 'feedback', title: 'Góp ý', description: 'Gửi ý kiến của bạn' },
  ]
  return (
    <section aria-labelledby="skills-heading">
      <div className="home-heading">
        <h2 id="skills-heading">Luyện tập nhanh</h2>
        <button
          type="button"
          className="home-link"
          aria-expanded={open}
          aria-controls="more-practice"
          onClick={toggleOpen}
        >
          {open ? 'Thu gọn' : 'Xem thêm'}
          <ChevronDown size={17} />
        </button>
      </div>
      <div className="home-skills">
        {skills.map(([id, title, description]) => (
          <Link to={pathFor(id)} key={id} aria-label={title}>
            <span aria-hidden="true" className="home-sprite" />
            <strong>{title}</strong>
            <span>{description}</span>
          </Link>
        ))}
      </div>
      <div hidden={!open} id="more-practice">
        <div className="home-more">
          {more.map(({ id, title, description }) => (
            <Link key={id} to={pathFor(id)} aria-label={title}>
              <span aria-hidden="true" className="home-more-sprite" />
              <strong>{title}</strong>
              <span>{description}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

const preference = [
  'a-weekend-in-london',
  'small-talk-at-work',
  'the-power-of-a-pause',
  'my-first-day-at-college',
  'coffee-with-a-friend',
]
function rank(slug: string) {
  const index = preference.indexOf(slug)
  return index < 0 ? preference.length : index
}

type ShelfFilter = 'featured' | 'level' | 'saved'
const groupSize = 4
export function LessonShelf({
  catalog,
  level,
  featuredId,
}: {
  catalog: UseQueryResult<CatalogPage>
  level: string
  featuredId?: string
}) {
  const { ids } = useSavedLessons()
  const [filter, setFilter] = useState<ShelfFilter>('featured')
  const [group, setGroup] = useState(0)
  const [playing, setPlaying] = useState<string | null>(null)
  function showGroup(index: number) {
    setPlaying(null)
    setGroup(index)
  }
  function changeFilter(next: ShelfFilter) {
    showGroup(0)
    setFilter(next)
  }
  const filters = new URLSearchParams({ cursor: '0', limit: '12', sort: 'newest' })
  const savedEmpty = filter === 'saved' && !ids.length
  if (filter === 'saved') filters.set('ids', ids.join(','))
  if (filter === 'level') filters.set('level', level)
  const filtered = useQuery({
    queryKey: ['catalog', 'home-filter', filters.toString()],
    queryFn: ({ signal }) => catalogApi.lessons(filters, signal),
    enabled: filter !== 'featured' && !savedEmpty,
  })
  const topics = useQuery({ queryKey: ['catalog', 'topics'], queryFn: catalogApi.topics })
  const active = filter === 'featured' ? catalog : filtered
  const items = savedEmpty ? [] : withSamples(active.data, filters)?.items || []
  const selected =
    filter === 'featured'
      ? items.filter((lesson) => lesson.id !== featuredId).sort((a, b) => rank(a.slug) - rank(b.slug))
      : items
  const link = filter === 'saved' ? '?saved=1' : filter === 'level' ? '?level=' + level : ''
  const groupCount = Math.ceil(selected.length / groupSize)
  const current = Math.min(group, Math.max(0, groupCount - 1))
  const visible = selected.slice(current * groupSize, (current + 1) * groupSize)
  const choices = [
    ['featured', 'Nổi bật', Flame],
    ['level', 'Trình độ ' + level, ChartNoAxesColumnIncreasing],
    ['saved', 'Đã lưu', Bookmark],
  ] as const
  return (
    <section className="home-shelf" aria-labelledby="lessons-heading">
      <div className="home-heading home-lesson-header">
        <h2 id="lessons-heading">Bài học cho bạn</h2>
        <div className="home-filters" role="group" aria-label="Lọc bài học">
          {choices.map(([id, label, Icon]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => changeFilter(id)}>
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <Link className="home-link" to={'/topics' + link}>
          Xem thư viện <ArrowRight size={16} />
        </Link>
      </div>
      {groupCount > 1 && (
        <div className="shelf-pager" role="group" aria-label="Chuyển nhóm bài học">
          <button
            type="button"
            aria-label="Nhóm bài trước"
            disabled={current === 0}
            onClick={() => showGroup(current - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <span aria-live="polite" aria-atomic="true">
            {current + 1} / {groupCount}
          </span>
          <button
            type="button"
            aria-label="Nhóm bài tiếp theo"
            disabled={current + 1 >= groupCount}
            onClick={() => showGroup(current + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
      {!savedEmpty && active.isPending ? (
        <div className="catalog-grid dashboard-catalog-grid" role="status" aria-label="Đang tải bài học">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="catalog-skeleton">
              <i />
              <span />
              <span />
            </div>
          ))}
        </div>
      ) : !savedEmpty && active.isError ? (
        <div className="home-empty" role="alert">
          Chưa tải được bài học.
          <button type="button" className="home-link" onClick={() => void active.refetch()}>
            Thử lại
          </button>
        </div>
      ) : selected.length ? (
        <div className="catalog-grid dashboard-catalog-grid">
          {visible.map((lesson) => (
            <HomeLessonCard
              key={lesson.id}
              lesson={lesson}
              topic={topics.data?.find((topic) => lesson.topicSlugs.includes(topic.slug))}
              playing={playing === lesson.id}
              onPlay={() => setPlaying(lesson.id)}
              onPause={() => setPlaying((id) => (id === lesson.id ? null : id))}
            />
          ))}
        </div>
      ) : (
        <div className="home-empty" role="status">
          {filter === 'saved'
            ? 'Bạn chưa lưu bài nào. Nhấn dấu trang trên bài học để lưu lại.'
            : filter === 'level'
              ? 'Chưa có bài cho trình độ ' + level + '.'
              : 'Chưa có thêm bài học.'}
          {filter === 'featured' ? (
            <Link className="home-link" to="/topics">
              Mở thư viện
            </Link>
          ) : (
            <button type="button" className="home-link" onClick={() => changeFilter('featured')}>
              Xem bài nổi bật
            </button>
          )}
        </div>
      )}
    </section>
  )
}
