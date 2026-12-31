import { useState } from 'react'
import { Check, Save, UserRound } from 'lucide-react'
import { useAuth } from './auth'
import { Link } from 'react-router-dom'
import { Professional } from './professional/Professional'
import { usePhone } from './professional/screens'
import { goals } from './Goals'
export function SettingsPage({ profile = false }: { profile?: boolean }) {
  const phone = usePhone()
  const { user, update } = useAuth()
  const [name, setName] = useState(user!.displayName),
    [goal, setGoal] = useState(user!.preferences.goal)
  const [cefr, setCefr] = useState(user!.preferences.cefr),
    [minutes, setMinutes] = useState(user!.preferences.dailyMinutes)
  const [timezone, setTimezone] = useState(user!.preferences.timezone),
    [locale, setLocale] = useState(user!.preferences.locale)
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState('')
  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await update({
        version: user!.preferences.version,
        displayName: name.trim(),
        goal,
        cefr,
        dailyMinutes: minutes,
        timezone,
        locale,
      })
      setMessage('Đã lưu thay đổi của bạn.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      {profile && phone && <Professional id="mobProfile" />}
      <div className="page-heading">
        <div>
          <h1>{profile ? 'Hồ sơ của tôi' : 'Cài đặt'}</h1>
          <p className="muted">Để hành trình này luôn phù hợp với bạn.</p>
        </div>
      </div>
      <div className="settings-layout">
        <aside className="profile-card">
          <span className="big-avatar">
            <UserRound size={33} />
          </span>
          <h2>{user!.displayName}</h2>
          <p>{user!.email}</p>
          <span className="pill">Thành viên Fish English · {user!.preferences.cefr}</span>
          <nav className="profile-extras">
            {[
              [profile ? '/settings' : '/profile', profile ? 'Cài đặt' : 'Hồ sơ cá nhân'],
              ['/progress', 'Tiến bộ của tôi'],
              ['/history', 'Lịch sử luyện tập'],
              ['/notes', 'Ghi chú cá nhân'],
              ['/rewards', 'Chuỗi ngày học'],
              ['/notify', 'Thông báo'],
              ['/pricing', 'Gói và thanh toán'],
              ['/affiliate', 'Mời bạn học'],
              ['/privacy-policy', 'Quyền riêng tư'],
              ['/contact-us', 'Hỗ trợ'],
              ['/menu', 'Tất cả tính năng'],
            ].map(([path, title]) => (
              <Link key={path} to={path}>
                {title}
                <span>›</span>
              </Link>
            ))}
          </nav>
        </aside>
        <form className="settings-form" onSubmit={save}>
          <h2>Thông tin cá nhân</h2>
          <label>
            Tên hiển thị
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              minLength={1}
              required
              autoComplete="name"
            />
          </label>
          <label>
            Email
            <input value={user!.email} readOnly type="email" />
            <small>Email đăng nhập được giữ cố định ở phiên bản này.</small>
          </label>
          <div className="form-divider" />
          <h2>Nhịp học của bạn</h2>
          <div className="form-columns">
            <label>
              Mục tiêu
              <select value={goal} onChange={(e) => setGoal(e.target.value as typeof goal)}>
                {goals.map((g) => (
                  <option value={g.id} key={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Trình độ
              <select value={cefr} onChange={(e) => setCefr(e.target.value as typeof cefr)}>
                {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <label>
              Thời gian mỗi ngày
              <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value) as typeof minutes)}>
                {[10, 15, 20, 30, 45, 60].map((m) => (
                  <option value={m} key={m}>
                    {m} phút
                  </option>
                ))}
              </select>
            </label>
            <label>
              Múi giờ
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                {[
                  ...new Set([
                    'Asia/Ho_Chi_Minh',
                    'Asia/Seoul',
                    'Asia/Tokyo',
                    'Europe/London',
                    'America/New_York',
                    user!.preferences.timezone,
                  ]),
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Ngôn ngữ ưu tiên
            <select value={locale} onChange={(e) => setLocale(e.target.value as typeof locale)}>
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
            </select>
            <small>Lựa chọn được lưu cho nội dung học. Giao diện dùng tiếng Việt.</small>
          </label>
          {error && (
            <p role="alert" className="error-box">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="success-box">
              <Check size={16} />
              {message}
            </p>
          )}
          <button className="btn primary" disabled={busy || !name.trim()}>
            {busy ? 'Đang lưu…' : 'Lưu thay đổi'}
            <Save size={17} />
          </button>
        </form>
      </div>
    </>
  )
}
