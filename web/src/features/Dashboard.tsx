import { FirstGuide } from './pilot/Path'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Flame,
  Headphones,
  Play,
  Sparkles,
  Goal,
} from 'lucide-react'
import { useAuth } from './auth'
import { catalogApi, type LessonCardData } from '../api/catalog'
import type { HistoryEntry, DashboardData } from '../api/study'
import { roomUrl, useDashboard } from './study/useProgress'
import { pathFor } from './professional/screens'
import { LessonShelf, SkillShortcuts } from './home/Practice'
import { WordPractice } from './home/WordPractice'
import { HomeFrogMascot } from './home/HomeFrogMascot'

const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function GoalPanel({ goal, data, weekday }: { goal: number; data?: DashboardData; weekday: number }) {
  const seconds = data?.activeSec ?? 0
  const minutes = Math.floor(seconds / 60)
  const percent = Math.min(100, Math.floor((seconds / (goal * 60)) * 100))
  const completed = !!data && minutes >= goal
  const week = data?.heatmap.slice(-weekday - 1)
  const studiedDays = days.reduce((count, _, i) => {
    const dayData = week?.[i]
    return count + (dayData && (dayData.activeSec > 0 || dayData.completed > 0) ? 1 : 0)
  }, 0)
  const streak = data?.streak ?? 0
  const statusText = !data
    ? 'Đang chờ đồng bộ'
    : completed
      ? 'Đã hoàn thành mục tiêu!'
      : seconds > 0 && !minutes
        ? seconds + ' giây đã học'
        : minutes
          ? 'Còn ' + (goal - minutes) + ' phút nữa'
          : data.heatmap[data.heatmap.length - 1]?.completed
            ? 'Tiếp tục luyện tập'
            : 'Bắt đầu bài học đầu tiên'

  return (
    <section className={'home-goal' + (completed ? ' is-complete' : '')} aria-labelledby="goal-heading">
      <Link to={pathFor('progress')} className="home-goal-title" aria-label="Xem tiến bộ">
        <span className="home-goal-icon" aria-hidden="true">
          <Goal size={21} strokeWidth={2.15} />
        </span>
        <h2 id="goal-heading">Mục tiêu hôm nay</h2>
        <span
          className={'home-goal-chip' + (streak > 0 ? ' has-streak' : '')}
          title={
            streak > 0 ? `Chuỗi học ${streak} ngày liên tiếp` : `Đã học ${studiedDays} trên 7 ngày trong tuần`
          }
        >
          {streak > 0 ? (
            <>
              <Flame size={12} aria-hidden="true" />
              {streak}
              <span className="home-goal-chip-unit"> ngày</span>
            </>
          ) : (
            <>
              {studiedDays}/7<span className="home-goal-chip-unit"> ngày</span>
            </>
          )}
        </span>
        <span className="home-goal-chevron" aria-hidden="true">
          <ChevronRight size={16} />
        </span>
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
          <svg viewBox="0 0 88 88" aria-hidden="true">
            <defs>
              <linearGradient id="home-goal-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffb129" />
                <stop offset="100%" stopColor="#f26623" />
              </linearGradient>
            </defs>
            <circle cx="44" cy="44" r="37" fill="#fff" stroke="#ffead2" strokeWidth="8" />
            <circle
              cx="44"
              cy="44"
              r="29"
              fill="none"
              stroke="#efc392"
              strokeWidth="1.25"
              strokeDasharray="1 5.07"
            />
            {percent > 0 && (
              <circle
                className="home-ring-arc"
                cx="44"
                cy="44"
                r="37"
                fill="none"
                strokeWidth="8.5"
                stroke="url(#home-goal-ring-grad)"
                strokeLinecap="round"
                pathLength="100"
                strokeDasharray={percent + ' 100'}
                transform="rotate(-90 44 44)"
              />
            )}
          </svg>
          <div className="home-ring-value">
            <strong>{percent}%</strong>
            <small>{completed ? 'xong' : 'hôm nay'}</small>
          </div>
        </div>
        <div className="daily-target">
          <b>
            <strong>{minutes}</strong>
            <span> / {goal} phút</span>
          </b>
          <p className={'home-goal-status' + (completed ? ' is-done' : seconds > 0 ? ' is-active' : '')}>
            {completed ? (
              <Sparkles size={13} aria-hidden="true" />
            ) : (
              <i className="home-goal-dot" aria-hidden="true" />
            )}
            <span>{statusText}</span>
          </p>
        </div>
      </div>
      <ol className="home-week" aria-label="Lịch học tuần này">
        {days.map((day, i) => {
          const dayData = week?.[i]
          const studied = !!dayData && (dayData.activeSec > 0 || dayData.completed > 0)
          const upcoming = i > weekday
          const isToday = weekday === i
          const dayMinutes = dayData ? Math.floor(dayData.activeSec / 60) : 0
          return (
            <li
              key={day}
              aria-current={isToday ? 'date' : undefined}
              className={(studied ? 'studied' : '') + (upcoming ? ' upcoming' : '')}
              title={
                studied
                  ? `${day}: ${dayMinutes > 0 ? dayMinutes + ' phút đã học' : 'Đã hoàn thành luyện tập'}`
                  : isToday
                    ? `${day}: Hôm nay`
                    : upcoming
                      ? `${day}: Sắp tới`
                      : `${day}: Chưa học`
              }
            >
              <em>{day}</em>
              <span>
                {studied ? (
                  <Check size={14} strokeWidth={3} aria-hidden="true" />
                ) : isToday ? (
                  <i className="home-today-core" aria-hidden="true" />
                ) : null}
                <span className="sr-only">{studied ? 'Đã học' : upcoming ? 'Sắp tới' : 'Chưa học'}</span>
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
  name,
}: {
  featured?: LessonCardData
  current?: HistoryEntry
  loading: boolean
  date: string
  greeting: string
  name: string
}) {
  const destination = current ? roomUrl(current) : featured ? '/lessons/' + featured.slug : pathFor('explore')
  return (
    <section className="reference-hero home-welcome" aria-label="Bài học tiếp theo">
      <HomeFrogMascot />
      <div className="home-hello">
        <Link className="home-date" to={pathFor('history')} title="Lịch sử luyện tập">
          <CalendarDays size={16} aria-hidden="true" />
          {date}
        </Link>
        <h1>
          {greeting}, <span className="home-learner-name">{name}!</span>
        </h1>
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
          greeting={greeting}
          name={user!.displayName.trim()}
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
