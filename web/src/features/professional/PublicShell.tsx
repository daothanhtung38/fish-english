import { useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X, ArrowRight, Headphones, PlayCircle } from 'lucide-react'
import { Brand } from '../../shared/Brand'
import { useAuth } from '../auth'
import { pathFor } from './screens'
const links = [
  ['explore', 'Khám phá'],
  ['path', 'Lộ trình'],
  ['exams', 'Luyện thi'],
  ['community', 'Cộng đồng'],
  ['blog', 'Blog'],
  ['price', 'Bảng giá'],
]
const groups = [
  {
    title: 'Học tập',
    items: [
      ['listen', 'Luyện nghe'],
      ['vocab', 'Từ vựng'],
      ['grammar', 'Ngữ pháp'],
      ['write', 'Luyện viết'],
    ],
  },
  {
    title: 'Về Fish English',
    items: [
      ['about', 'Giới thiệu'],
      ['advisors', 'Cố vấn'],
      ['author', 'Tác giả'],
      ['blog', 'Blog'],
    ],
  },
  {
    title: 'Hỗ trợ',
    items: [
      ['contact', 'Liên hệ'],
      ['feedback', 'Góp ý'],
      ['terms', 'Điều khoản'],
      ['policy', 'Quyền riêng tư'],
    ],
  },
]
export function SoundBars({ count = 42 }: { count?: number }) {
  return (
    <span className="sample-bars" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ height: 6 + Math.round(Math.abs(Math.sin(i * 5) * Math.cos(i * 1.93)) * 25) }} />
      ))}
    </span>
  )
}
export function PublicShell({ children }: { children: ReactNode }) {
  const { user } = useAuth(),
    [open, setOpen] = useState(false)
  return (
    <div className="public-study">
      <header>
        <div className="public-wrap">
          <Brand />
          <nav className={open ? 'open' : ''} aria-label="Trang công khai">
            {links.map(([id, name]) => (
              <NavLink key={id} to={pathFor(id)} onClick={() => setOpen(false)}>
                {name}
              </NavLink>
            ))}
          </nav>
          <div className="public-actions">
            {user ? (
              <Link to="/dashboard" className="btn primary">
                Vào góc học tập <ArrowRight size={17} />
              </Link>
            ) : (
              <>
                <Link to="/login">Đăng nhập</Link>
                <Link className="btn primary" to="/register">
                  Học miễn phí
                </Link>
              </>
            )}
            <button
              className="icon-btn"
              aria-label="Danh mục"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className="public-wrap">{children}</main>
      <footer>
        <div className="public-wrap">
          <section>
            <Brand />
            <p>
              Tiếng Anh cho những cuộc trò chuyện
              <br /> bạn muốn bắt đầu.
            </p>
          </section>
          {groups.map((group) => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              {group.items.map(([id, name]) => (
                <Link key={id} to={pathFor(id)}>
                  {name}
                </Link>
              ))}
            </section>
          ))}
        </div>
      </footer>
    </div>
  )
}
export function PublicHero() {
  const { user } = useAuth()
  return (
    <section className="public-hero">
      <b>FISH ENGLISH　 /　 A1 – C2</b>
      <h1>
        Tiếng Anh cho những
        <br />
        cuộc trò chuyện thật
      </h1>
      <p>
        Nghe hội thoại, luyện nói theo từng câu và ôn lại những từ bạn vừa gặp. Mỗi ngày một bài theo trình độ
        của bạn.
      </p>
      <div>
        <Link className="btn white" to={user ? '/dashboard' : '/register'}>
          {user ? 'Tiếp tục học' : 'Bắt đầu miễn phí'} <ArrowRight size={19} />
        </Link>
        <Link to={pathFor('mode')}>
          <PlayCircle size={23} /> Học thử một bài
        </Link>
      </div>
      <Link className="public-audio" to="/lessons/a-weekend-in-london">
        <Headphones size={21} /> A weekend in London <SoundBars count={36} />
        <small>06:20</small>
      </Link>
    </section>
  )
}
