import { FirstGuide } from './pilot/Path'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Headphones,
  Play,
  Target,
} from 'lucide-react'
import { useAuth } from './auth'
import { catalogApi, type LessonCardData } from '../api/catalog'
import type { HistoryEntry, DashboardData } from '../api/study'
import { roomUrl, useDashboard } from './study/useProgress'
import { pathFor } from './professional/screens'
import { LessonShelf, SkillShortcuts } from './home/Practice'
import { WordPractice } from './home/WordPractice'

const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function GoalPanel({ goal, data, weekday }: { goal: number; data?: DashboardData; weekday: number }) {
  const seconds = data?.activeSec ?? 0
  const minutes = Math.floor(seconds / 60)
  const percent = Math.min(100, Math.floor((seconds / (goal * 60)) * 100))
  const week = data?.heatmap.slice(-weekday - 1)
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
          aria-valuenow={Math.min(goal, minutes)}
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
            {!data
              ? 'Đang chờ đồng bộ'
              : minutes >= goal
                ? 'Đã hoàn thành mục tiêu!'
                : seconds > 0 && !minutes
                  ? seconds + ' giây đã học'
                  : minutes
                    ? 'Còn ' + (goal - minutes) + ' phút nữa'
                    : data.heatmap[data.heatmap.length - 1]?.completed
                      ? 'Tiếp tục luyện tập'
                      : 'Bắt đầu bài học đầu tiên'}
          </span>
        </div>
      </div>
      <ol className="home-week" aria-label="Lịch học tuần này">
        {days.map((day, i) => {
          const dayData = week?.[i]
          const studied = !!dayData && (dayData.activeSec > 0 || dayData.completed > 0)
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
  date,
  greeting,
}: {
  featured?: LessonCardData
  current?: HistoryEntry
  loading: boolean
  date: string
  greeting: string
}) {
  const destination = current ? roomUrl(current) : featured ? '/lessons/' + featured.slug : pathFor('explore')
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
          {current || featured ? (
            <>
              <Headphones size={17} />
              <span lang="en" title={current?.title ?? featured?.title}>
                {current?.title ?? featured?.title}
              </span>
              <small>
                {current
                  ? (current.mode === 'shadowing' ? 'Shadowing · ' : 'Nghe chép · ') +
                    'Câu ' +
                    current.cursor +
                    '/' +
                    current.total
                  : featured?.cefr + ' · ' + featured?.segmentCount + ' câu'}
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
              {current ? 'Tiếp tục học' : 'Khám phá bài học'}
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
  const { dailyMinutes, timezone, cefr } = user!.preferences
  const progress = useDashboard()
  const catalog = useQuery({
    queryKey: ['catalog', 'dashboard'],
    queryFn: ({ signal }) =>
      catalogApi.lessons(new URLSearchParams({ limit: '12', sort: 'newest', cursor: '0' }), signal),
  })
  const available = catalog.data?.items.filter((lesson) => !lesson.locked) ?? []
  const current = progress.data?.unfinished[0]
  const featured = current
    ? available.find((l) => l.slug === current.slug)
    : available.find((l) => l.cefr === cefr) || available[0]
  const now = new Date()
  const timeZone = progress.data?.timezone ?? timezone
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
          current={current}
          loading={progress.isPending || (!current && catalog.isPending)}
        />
        <GoalPanel data={progress.data} goal={progress.data?.goalMinutes ?? dailyMinutes} weekday={weekday} />
      </div>
      {progress.isError && (
        <p role="alert" className="error-box">
          Chưa tải được tiến độ. <button onClick={() => void progress.refetch()}>Thử lại</button>
        </p>
      )}
      {!!progress.data?.due.length && (
        <Link to="/review/cards" className="home-due">
          <span>
            <BookOpen size={20} />
            {progress.data.due.length} thẻ từ đến hạn
          </span>
          <span>
            Ôn ngay <ArrowRight size={16} />
          </span>
        </Link>
      )}
      <FirstGuide />
      <SkillShortcuts />
      <LessonShelf catalog={catalog} level={cefr} featuredId={featured?.id} />
      <WordPractice day={Number(format('en-US', { day: 'numeric' }))} />
    </div>
  )
}
