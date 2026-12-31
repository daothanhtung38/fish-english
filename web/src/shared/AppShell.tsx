import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  Search,
  ChevronDown,
  Bell,
  Flame,
  Gem,
  MessageCircle,
  LayoutGrid,
  Home,
  Compass,
  Layers,
  UserRound,
} from 'lucide-react'
import { useDashboard } from '../features/study/useProgress'
import { Brand } from './Brand'
import { useAuth } from '../features/auth'

import { pathFor, routeFor, screens } from '../features/professional/screens'
type NavigationItem = { label: string; icon: string; to: string; badge?: string; marker?: boolean }
const menus: { label: string; items: NavigationItem[] }[] = [
  {
    label: '',
    items: [
      { label: 'Trang chủ', icon: 'homeIcon', to: '/dashboard' },
      { label: 'Lộ trình', icon: 'mapIcon', to: '/learning-path' },
      { label: 'Khám phá', icon: 'compass', to: '/topics' },
      { label: 'Trò chơi', to: pathFor('games'), icon: 'joy', badge: '11' },
    ],
  },
  {
    label: 'LUYỆN TẬP',
    items: [
      { label: 'Nghe chép', icon: 'sound', to: '/dictation' },
      { label: 'Shadowing', icon: 'micBuddy', to: '/shadowing' },
      { label: 'Từ vựng', to: pathFor('vocab'), icon: 'cards', marker: true },
      { label: 'Ngữ pháp', to: pathFor('grammar'), icon: 'abcIcon' },
      { label: 'Đọc & Podcast', to: pathFor('stories'), icon: 'bookIcon' },
      { label: 'Luyện viết', to: pathFor('write'), icon: 'pencil' },
      { label: 'Luyện nói', to: pathFor('voice'), icon: 'chatIcon' },
      { label: 'Luyện thi', to: pathFor('exams'), icon: 'testIcon' },
    ],
  },
  {
    label: 'CÙNG BẠN BÈ',
    items: [
      { label: 'Cộng đồng', to: pathFor('community'), icon: 'chatIcon' },
      { label: 'Xếp hạng', to: pathFor('rank'), icon: 'trophy' },
      { label: 'Đổi quà', to: pathFor('shop'), icon: 'coin' },
    ],
  },
]
function NavigationContents({ item }: { item: NavigationItem }) {
  return (
    <>
      <img
        className="nav-art"
        src={'/assets/navigation/' + item.icon + '.svg'}
        width={24}
        height={24}
        alt=""
      />
      <span className="nav-text">{item.label}</span>
      {item.badge && (
        <span className="nav-badge" aria-hidden="true">
          {item.badge}
        </span>
      )}
      {item.marker && <span className="nav-marker" aria-hidden="true" />}
    </>
  )
}
export function AppShell() {
  const { data: progress } = useDashboard()
  const { user, logout } = useAuth(),
    nav = useNavigate()
  const { pathname } = useLocation()
  const current =
    pathname.startsWith('/vocabulary/') && !routeFor(pathname)
      ? 'vocab'
      : pathname.startsWith('/lessons/shadowing/')
        ? 'shadow'
        : pathname.startsWith('/lessons/dictation/')
          ? 'listen'
          : screens[routeFor(pathname) || '']?.active
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        nav('/dictionary')
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [nav])
  useEffect(() => {
    setOpen(false)
  }, [pathname])
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  function toggleNavigation() {
    if (window.matchMedia('(max-width:760px)').matches) setOpen(!open)
    else setCollapsed(!collapsed)
  }
  async function signout() {
    setBusy(true)
    try {
      await logout()
      nav('/login', { replace: true })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const initial = user!.displayName.trim().charAt(0).toUpperCase()
  const navigation = user!.roles.some((role) => role === 'EDITOR' || role === 'ADMIN')
    ? [
        ...menus,
        { label: 'BIÊN TẬP', items: [{ label: 'Quản lý học liệu', icon: 'pencil', to: '/editor/lessons' }] },
      ]
    : menus
  return (
    <div className={'app-shell ' + (collapsed ? 'collapsed' : '')}>
      <a href="#main" className="skip-link">
        Đến nội dung chính
      </a>
      {open && (
        <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Đóng điều hướng" />
      )}
      <aside className={'sidebar ' + (open ? 'open' : '')}>
        <div className="sidebar-brand">
          <Brand to="/dashboard" />
          <button className="icon-btn mobile-only" aria-label="Đóng menu" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Điều hướng chính" className="side-nav">
          {navigation.map((g, j) => (
            <div className="nav-group" key={j}>
              {g.label && <span className="nav-label">{g.label}</span>}
              {g.items.map((item) => (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end
                  title={item.label}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    'nav-item ' + (isActive || (current && pathFor(current) === item.to) ? 'active' : '')
                  }
                  onClick={() => setOpen(false)}
                >
                  <NavigationContents
                    item={item.marker ? { ...item, marker: !!progress?.due.length } : item}
                  />
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link className="plus-card" to="/pricing">
            <img src="/assets/navigation/crown.svg" width={37} height={32} alt="" />
            <b>Fish Plus</b>
            <span>Xem gói học</span>
          </Link>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar">
          <button
            className="icon-btn desktop-only"
            aria-label="Mở điều hướng"
            aria-expanded={!collapsed}
            onClick={toggleNavigation}
          >
            <PanelLeftClose size={20} />
          </button>
          <button
            className="icon-btn mobile-only"
            aria-label="Mở điều hướng"
            aria-expanded={open}
            onClick={toggleNavigation}
          >
            <Menu size={21} />
          </button>
          <div className="topbar-rule" />
          <Link className="dictionary-preview" to="/dictionary" aria-label="Tra từ điển Anh – Việt">
            <Search size={18} />
            <span>Tra từ điển Anh – Việt</span>
            <kbd>Ctrl K</kbd>
          </Link>
          <div className="phone-brand">
            <Brand to="/dashboard" />
          </div>
          <span className="topbar-spacer" />
          <Link to="/progress" className="tool-balance streak">
            <Flame size={18} />
            {progress?.streak ?? '–'} ngày
          </Link>
          <Link to="/progress" className="tool-balance gems">
            <Gem size={19} />
            {progress?.xp.toLocaleString('vi-VN') ?? '–'} XP
          </Link>
          <Link className="icon-btn tool-inbox" to="/chat" aria-label="Tin nhắn" title="Tin nhắn">
            <MessageCircle size={19} />
          </Link>
          <Link className="icon-btn tool-bell" to="/notify" aria-label="Thông báo" title="Thông báo">
            <Bell size={19} />
          </Link>
          <Link to="/profile" className="topbar-profile">
            <span className="avatar">
              {user!.email.endsWith('@luma.local') ? (
                <img src="/assets/professional/p2.jpg" alt="" />
              ) : (
                initial
              )}
            </span>
            <span>
              <b>{user!.displayName}</b>
              <small>
                {user!.preferences.cefr} · {user!.preferences.dailyMinutes} phút/ngày
              </small>
            </span>
          </Link>
          <Link to="/settings" className="icon-btn tool-settings" title="Cài đặt" aria-label="Cài đặt">
            <ChevronDown size={17} />
          </Link>
          <Link
            to="/menu"
            className="icon-btn tool-menu"
            title="Tất cả tính năng"
            aria-label="Tất cả tính năng"
          >
            <LayoutGrid size={17} />
          </Link>
          <button
            className="icon-btn"
            onClick={() => void signout()}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            disabled={busy}
          >
            <LogOut size={18} />
          </button>
        </header>
        <main id="main" className="app-main" tabIndex={-1}>
          {error && (
            <div role="alert" className="error-box">
              {error}
              <button onClick={() => setError('')} aria-label="Đóng">
                ×
              </button>
            </div>
          )}
          <Suspense
            fallback={
              <p role="status" className="muted">
                Đang mở trang…
              </p>
            }
          >
            <Outlet key={user!.id} />
          </Suspense>
        </main>
        <nav className="bottom-tabs" aria-label="Điều hướng nhanh">
          {[
            { id: 'home', label: 'Trang chủ', Icon: Home },
            { id: 'explore', label: 'Khám phá', Icon: Compass },
            { id: 'flash', label: 'Ôn tập', Icon: Layers },
            { id: 'community', label: 'Kết nối', Icon: MessageCircle },
            { id: 'profile', label: 'Cá nhân', Icon: UserRound },
          ].map(({ id, label, Icon }) => (
            <NavLink key={id} to={pathFor(id)}>
              <Icon size={21} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
