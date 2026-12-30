import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CalendarDays, Check, ChevronRight, Headphones, Play, Target } from 'lucide-react'
import { useAuth } from './auth'
import { catalogApi, type LessonCardData } from '../api/catalog'
import { studyApi, type Session } from '../api/study'
import { pathFor } from './professional/screens'
import { LessonShelf, SkillShortcuts } from './home/Practice'
import { WordPractice } from './home/WordPractice'

const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function GoalPanel({ goal, demo, weekday }: { goal: number; demo: boolean; weekday: number }) {
  // Only local demo accounts have sample activity until study tracking is connected.
  const minutes = demo ? Math.min(12, goal) : 0
  const percent = Math.round((minutes / goal) * 100)
  return (
    <section className="home-goal" aria-labelledby="goal-heading">
      <Link to={pathFor('progress')} className="home-goal-title" aria-label="Xem tiến bộ">
        <Target size={21} />
        <h2 id="goal-heading">Mục tiêu hôm nay</h2>
        <ChevronRight size={18} />
      </Link>
      <div className="home-goal-stats">
        <div
          className="home-ring"
          role="progressbar"
          aria-label="Tiến độ mục tiêu trong ngày"
          aria-valuenow={minutes}
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuetext={minutes + ' trên ' + goal + ' phút'}
        >
          <svg viewBox="0 0 80 80" aria-hidden="true">
            <circle cx="40" cy="40" r="35" fill="none" strokeWidth="8" stroke="#e8f2f5" />
            {percent > 0 && (
              <circle
                cx="40"
                cy="40"
                r="35"
                fill="none"
                strokeWidth="8"
                stroke="var(--brand-teal)"
                strokeLinecap="round"
                pathLength="100"
                strokeDasharray={percent + ' 100'}
                transform="rotate(-90 40 40)"
              />
            )}
          </svg>
          <strong>{percent}%</strong>
        </div>
        <div className="daily-target">
          <b>
            <strong>{minutes}</strong> / {goal} phút
          </b>
          <span>
            {minutes === goal
              ? 'Đã hoàn thành mục tiêu!'
              : minutes
                ? 'Còn ' + (goal - minutes) + ' phút nữa'
                : 'Bắt đầu bài học đầu tiên'}
          </span>
        </div>
      </div>
      <ol className="home-week" aria-label="Lịch học tuần này">
        {days.map((day, i) => {
          const studied = demo && i <= weekday
          return (
            <li
              key={day}
              aria-current={weekday === i ? 'date' : undefined}
              className={studied ? 'studied' : ''}
            >
              {day}
              <span>
                {studied && <Check size={15} strokeWidth={3} aria-hidden="true" />}
                <span className="sr-only">{studied ? 'Đã học' : i > weekday ? 'Sắp tới' : 'Chưa học'}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Welcome({
  featured,
  current,
  loading,
  resume,
  date,
  greeting,
}: {
  featured?: LessonCardData
  current?: Session
  loading: boolean
  resume: boolean
  date: string
  greeting: string
}) {
  const destination = resume
    ? current && current.lesson.slug !== 'coffee-with-a-friend'
      ? '/lessons/dictation/' + current.lesson.slug
      : pathFor('listenActive')
    : featured
      ? '/lessons/' + featured.slug
      : pathFor('explore')
  return (
    <section className="reference-hero home-welcome" aria-label="Bài học tiếp theo">
      <img
        className="home-ocean"
        src="/assets/fish-ocean.webp"
        alt=""
        width="2172"
        height="724"
        fetchPriority="high"
      />
      <div className="home-hello">
        <Link className="home-date" to={pathFor('history')} title="Lịch sử luyện tập">
          <CalendarDays size={16} />
          {date}
        </Link>
        <h1>{greeting}</h1>
        <div className="home-current">
          {featured ? (
            <>
              <Headphones size={17} />
              <span lang="en" title={featured.title}>
                {featured.title}
              </span>
              <small>
                {current
                  ? 'Câu ' + current.cursor + '/' + current.total
                  : featured.cefr + ' · ' + featured.segmentCount + ' câu'}
              </small>
            </>
          ) : loading ? (
            'Đang tải bài học…'
          ) : (
            'Chọn một bài học trong thư viện.'
          )}
        </div>
        <div className="home-actions">
          {loading ? (
            <span className="home-start" role="status">
              Đang tải…
            </span>
          ) : (
            <Link to={destination} className="home-start">
              <Play size={15} fill="currentColor" />
              {resume ? 'Tiếp tục học' : 'Khám phá bài học'}
            </Link>
          )}
          <Link to={pathFor('path')} className="home-path">
            Lộ trình của tôi <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}

export function Dashboard() {
  const { user } = useAuth()
  const { dailyMinutes, timezone: timeZone, cefr, goal } = user!.preferences
  const demo = user!.email.endsWith('@luma.local')
  const catalog = useQuery({
    queryKey: ['catalog', 'dashboard'],
    queryFn: ({ signal }) =>
      catalogApi.lessons(new URLSearchParams({ limit: '12', sort: 'newest', cursor: '0' }), signal),
  })
  const available = catalog.data?.items.filter((lesson) => !lesson.locked) ?? []
  let last: string | null = null
  try {
    last = localStorage.getItem('fish:last-study:' + user!.id)
  } catch {
    /* Local storage may be disabled. */
  }
  const recent = useQuery({
    queryKey: ['study', 'recent', user!.id, last],
    queryFn: () => studyApi.session(last!),
    enabled: !!last,
  }).data
  const current = recent && recent.done < recent.total ? recent : undefined
  const resume =
    available.find((lesson) => lesson.id === current?.lesson.lessonId) ||
    (demo && available.find((lesson) => lesson.slug === 'coffee-with-a-friend'))
  const featured = resume || available.find((lesson) => lesson.cefr === cefr) || available[0]
  const now = new Date()
  const format = (locale: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(now)
  const hour = Number(format('en', { hour: 'numeric', hourCycle: 'h23' }))
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'
  const date = format('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(
    format('en-US', { weekday: 'short' }),
  )
  return (
    <div className="fish-home">
      <div className="home-overview">
        <Welcome
          date={date}
          greeting={greeting + ', ' + user!.displayName.trim() + '!'}
          featured={featured}
          current={current && current.lesson.lessonId === featured?.id ? current : undefined}
          loading={catalog.isPending}
          resume={!!resume}
        />
        <GoalPanel demo={demo} goal={dailyMinutes} weekday={weekday} />
      </div>
      <SkillShortcuts ielts={goal === 'IELTS'} />
      <LessonShelf catalog={catalog} level={cefr} featuredId={featured?.id} />
      <WordPractice day={Number(format('en-US', { day: 'numeric' }))} />
    </div>
  )
}
