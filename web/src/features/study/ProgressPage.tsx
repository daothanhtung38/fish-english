import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  Clock3,
  Flame,
  History,
  NotebookPen,
  Search,
  Target,
  Zap,
} from 'lucide-react'
import { studyApi, type HistoryEntry, type Memo } from '../../api/study'
import { useAuth } from '../auth'
import { useDashboard, useRefreshProgress, roomUrl } from './useProgress'
import './progress.css'

const tabs = [
  { to: '/progress', title: 'Tiến bộ', icon: ChartNoAxesColumn },
  { to: '/history', title: 'Lịch sử luyện tập', icon: History },
  { to: '/notes', title: 'Ghi chú cá nhân', icon: NotebookPen },
]
function duration(seconds: number) {
  if (!seconds) return '0 phút'
  return [
    seconds >= 60 ? Math.floor(seconds / 60) + ' phút' : '',
    seconds % 60 ? (seconds % 60) + ' giây' : '',
  ]
    .filter(Boolean)
    .join(' ')
}
function timestamp(value: string, timezone: string) {
  return new Date(value).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: timezone,
  })
}
function Empty({ text }: { text: string }) {
  return (
    <div className="pg-empty">
      <p>{text}</p>
      <Link to="/dictation">
        Khám phá bài học <ArrowRight size={16} />
      </Link>
    </div>
  )
}
function Status({ retry }: { retry?: () => void }) {
  return retry ? (
    <div className="pg-empty" role="alert">
      Chưa tải được dữ liệu. <button onClick={retry}>Thử lại</button>
    </div>
  ) : (
    <p role="status">Đang tải dữ liệu…</p>
  )
}
function SessionList({ entries }: { entries: HistoryEntry[] }) {
  const { user } = useAuth()
  return (
    <div className="pg-list">
      {entries.map((e) => (
        <Link key={e.sessionId} to={roomUrl(e)} className="pg-entry">
          <img alt="" src={e.coverUrl || '/assets/study.jpg'} />
          <div>
            <small>
              {e.mode === 'dictation' ? 'Nghe chép' : 'Shadowing'} · {e.cefr}
            </small>
            <h3 lang="en">{e.title}</h3>
            <time dateTime={e.updatedAt}>{timestamp(e.updatedAt, user!.preferences.timezone)}</time>
          </div>
          <div className="pg-count">
            <span>
              {e.done === e.total ? (
                <>
                  <Check size={15} /> Đã xong
                </>
              ) : (
                e.done + ' / ' + e.total + ' câu'
              )}
            </span>
            <progress value={e.done} max={e.total} aria-label={e.title} />
          </div>
          <ChevronRight size={18} />
        </Link>
      ))}
    </div>
  )
}
function Overview() {
  const [date, pick] = useState('')
  const query = useDashboard()
  const data = query.data
  if (!data) return <Status retry={query.isError ? () => void query.refetch() : undefined} />
  const week = data.heatmap.slice(-7)
  const selected = data.heatmap.find((d) => d.date === date) ?? data.heatmap[data.heatmap.length - 1]
  const max = Math.max(60, ...week.map((d) => d.activeSec))
  const metrics = [
    { label: 'Học hôm nay', value: duration(data.activeSec), icon: Clock3 },
    { label: 'Mục tiêu ngày', value: data.goalMinutes + ' phút', icon: Target },
    { label: 'Chuỗi hiện tại', value: data.streak + ' ngày', icon: Flame },
    { label: 'Tổng điểm', value: data.xp.toLocaleString('vi-VN') + ' XP', icon: Zap },
  ]
  return (
    <>
      <div className="pg-metrics">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div key={label}>
            <span>
              <Icon size={18} />
              {label}
            </span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="pg-grid">
        <section className="pg-card">
          <h2>7 ngày gần nhất</h2>
          <p>
            {duration(week.reduce((sum, d) => sum + d.activeSec, 0))} · {week.filter((d) => d.goalMet).length}{' '}
            ngày đạt mục tiêu
          </p>
          <div className="pg-bars">
            {week.map((d) => (
              <div key={d.date} title={duration(d.activeSec)}>
                <b>{d.activeSec >= 60 ? Math.floor(d.activeSec / 60) + '′' : d.activeSec + 's'}</b>
                <div>
                  <i
                    style={{ height: (100 * d.activeSec) / max + '%', minHeight: d.activeSec ? 3 : 0 }}
                    data-today={d.date === data.today}
                  />
                </div>
                <small>
                  {d.date.slice(8)}/{d.date.slice(5, 7)}
                </small>
              </div>
            ))}
          </div>
        </section>
        <section className="pg-card">
          <h2>Nhịp học 12 tuần</h2>
          <p>
            {data.heatmap.filter((d) => d.completed || d.activeSec).length} ngày hoạt động ·{' '}
            {data.heatmap.reduce((n, d) => n + d.completed, 0)} câu mới hoàn thành
          </p>
          <div className="pg-map" role="group" aria-label="Lịch học trong 84 ngày qua">
            {data.heatmap.map((d) => (
              <button
                type="button"
                key={d.date}
                aria-label={d.date + ' · ' + duration(d.activeSec) + ' · ' + d.xp + ' XP'}
                aria-pressed={selected.date === d.date}
                tabIndex={selected.date === d.date ? 0 : -1}
                onClick={() => pick(d.date)}
                onKeyDown={(e) => {
                  const offset = (
                    { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 } as Record<string, number>
                  )[e.key]
                  if (!offset) return
                  e.preventDefault()
                  const next = data.heatmap.indexOf(d) + offset
                  if (!data.heatmap[next]) return
                  pick(data.heatmap[next].date)
                  const buttons = e.currentTarget.parentElement?.children
                  ;(buttons?.[next] as HTMLButtonElement)?.focus()
                }}
                title={d.date + ' · ' + duration(d.activeSec) + ' · ' + d.xp + ' XP'}
                data-level={
                  d.goalMet
                    ? 3
                    : d.activeSec >= data.goalMinutes * 30
                      ? 2
                      : d.completed || d.activeSec
                        ? 1
                        : 0
                }
              />
            ))}
          </div>
          <div className="pg-row">
            <small aria-live="polite">
              {selected.date.split('-').reverse().join('/')} · {duration(selected.activeSec)} · {selected.xp}{' '}
              XP
            </small>
            <div className="pg-key">
              Ít <i />
              <i data-level="1" />
              <i data-level="2" />
              <i data-level="3" /> Nhiều
            </div>
          </div>
        </section>
      </div>
      <section className="pg-card">
        <div className="pg-row">
          <h2>Đang học</h2>
          <Link to="/history">
            Xem lịch sử <ArrowRight size={16} />
          </Link>
        </div>
        {data.unfinished.length ? (
          <SessionList entries={data.unfinished.slice(0, 5)} />
        ) : (
          <Empty text="Bạn chưa có bài học dở." />
        )}
      </section>
      <div className="pg-foot">
        Ngày học tính theo {data.timezone}. Mỗi câu mới được tính 10 XP cho từng chế độ và phiên bản.{' '}
        <Link to="/settings">Đổi mục tiêu</Link>
      </div>
    </>
  )
}
function Sessions() {
  const { user } = useAuth()
  const [mode, filter] = useState('')
  const [text, search] = useState('')
  const query = useQuery({ queryKey: ['progress', user!.id, 'history'], queryFn: studyApi.history })
  if (!query.data) return <Status retry={query.isError ? () => void query.refetch() : undefined} />
  const entries = query.data.filter(
    (e) => (!mode || e.mode === mode) && e.title.toLowerCase().includes(text.toLowerCase().trim()),
  )
  return (
    <section className="pg-card">
      <div className="pg-filter">
        <label>
          <Search size={17} />
          <input
            type="search"
            aria-label="Tìm bài đã học"
            value={text}
            onChange={(e) => search(e.target.value)}
            placeholder="Tìm bài đã học…"
          />
        </label>
        <select aria-label="Chế độ học" value={mode} onChange={(e) => filter(e.target.value)}>
          <option value="">Mọi chế độ</option>
          <option value="dictation">Nghe chép</option>
          <option value="shadowing">Shadowing</option>
        </select>
      </div>
      {entries.length ? (
        <SessionList entries={entries} />
      ) : (
        <Empty
          text={query.data.length ? 'Không có bài phù hợp với bộ lọc.' : 'Chưa có lượt luyện tập nào.'}
        />
      )}
    </section>
  )
}
function NoteCard({ memo, timezone }: { memo: Memo; timezone: string }) {
  const [body, change] = useState<string>()
  const [error, report] = useState('')
  const [busy, working] = useState(false)
  const refresh = useRefreshProgress()
  async function save() {
    if (body === undefined) return
    working(true)
    try {
      await studyApi.saveNote(memo.segmentId, body, memo.version)
      change(undefined)
      report('')
      refresh()
    } catch (e) {
      report((e as Error).message)
    } finally {
      working(false)
    }
  }
  return (
    <article className="pg-card">
      <small>
        Câu {memo.seq} · {timestamp(memo.updatedAt, timezone)}
      </small>
      <h2>{memo.title}</h2>
      {body === undefined ? (
        <>
          <p>{memo.body}</p>
          <button onClick={() => change(memo.body)}>
            <NotebookPen size={16} />
            Chỉnh sửa
          </button>
        </>
      ) : (
        <>
          <textarea
            autoFocus
            value={body}
            disabled={busy}
            maxLength={3000}
            aria-label="Nội dung ghi chú"
            onChange={(e) => change(e.target.value)}
          />
          {error && <p role="alert">{error}</p>}
          <div className="pg-row">
            <button disabled={busy} onClick={() => change(undefined)}>
              Hủy
            </button>
            <button disabled={busy} onClick={() => void save()}>
              {body.trim() ? 'Lưu thay đổi' : 'Xóa ghi chú'}
            </button>
          </div>
        </>
      )}
    </article>
  )
}
function Notes() {
  const { user } = useAuth()
  const query = useQuery({
    queryKey: ['progress', user!.id, 'notes'],
    queryFn: studyApi.notes,
    refetchOnWindowFocus: false,
  })
  const [text, search] = useState('')
  if (!query.data) return <Status retry={query.isError ? () => void query.refetch() : undefined} />
  const list = query.data.filter((n) =>
    (n.title + ' ' + n.body).toLowerCase().includes(text.toLowerCase().trim()),
  )
  return (
    <>
      <div className="pg-filter">
        <label>
          <Search size={17} />
          <input
            type="search"
            aria-label="Tìm ghi chú"
            placeholder="Tìm theo tên bài hoặc nội dung…"
            value={text}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      {list.length ? (
        <div className="pg-grid pg-notes">
          {list.map((n) => (
            <NoteCard key={n.segmentId} memo={n} timezone={user!.preferences.timezone} />
          ))}
        </div>
      ) : (
        <Empty
          text={
            query.data.length
              ? 'Không tìm thấy ghi chú phù hợp.'
              : 'Ghi chú riêng trong phòng học sẽ xuất hiện ở đây.'
          }
        />
      )}
    </>
  )
}
export default function ProgressPage() {
  const { pathname } = useLocation()
  return (
    <div className="pg-root">
      <h1>{tabs.find((t) => t.to === pathname)?.title}</h1>
      <nav aria-label="Hoạt động học tập">
        {tabs.map(({ to, title, icon: Icon }) => (
          <NavLink to={to} key={to}>
            <Icon size={17} />
            {title}
          </NavLink>
        ))}
      </nav>
      {pathname === '/history' ? <Sessions /> : pathname === '/notes' ? <Notes /> : <Overview />}
    </div>
  )
}
