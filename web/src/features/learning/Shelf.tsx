import { useState } from 'react'
import { Link, NavLink, useLocation, useParams } from 'react-router-dom'
import { BookOpen, Headphones, ArrowRight, Radio, LibraryBig, Bookmark, FilePenLine } from 'lucide-react'
import { cover, latest, link, Waiting, useLibrary, useData, type Edition, type Schema } from './common'
import { clock } from '../study/timing'

const links = [
  ['/stories', 'Truyện song ngữ'],
  ['/podcasts', 'Podcast'],
  ['/reading', 'Đọc hiểu'],
  ['/shorts', 'Nghe liên tục'],
  ['/community-lessons/channels', 'Kênh'],
  ['/community-lessons/mine', 'Bài của tôi'],
  ['/imports', 'Bài đã nhập'],
]
function Work({ item }: { item: Edition }) {
  return (
    <Link className="lr-card" to={link(item)}>
      <div>
        <img src={cover(item.cover)} alt="" />
        <b>{item.cefr}</b>
        <span>
          {item.kind === 'PODCAST' ? <Headphones /> : <BookOpen />}
          {clock(item.durationMs)}
        </span>
      </div>
      <section>
        <h3>{item.title}</h3>
        <p>
          {item.bookmark
            ? 'Tiếp tục · Đoạn ' + item.bookmark.paragraphId
            : item.kind === 'PODCAST'
              ? 'Nghe podcast'
              : 'Đọc song ngữ'}{' '}
          <ArrowRight />
        </p>
      </section>
      {item.bookmark && <progress value={item.bookmark.positionMs} max={item.durationMs} />}
    </Link>
  )
}
export default function Shelf() {
  const { data, error } = useLibrary(),
    { pathname } = useLocation(),
    { channel } = useParams()
  const [level, filter] = useState(''),
    [saved, toggle] = useState(false)
  if (!data) return <Waiting error={error} />
  const { channels, editions, mine } = data
  const group = channels.find((c) => c.slug === channel)
  const podcast = pathname === '/podcasts',
    personal = pathname.endsWith('/mine'),
    directory = pathname.endsWith('/channels')
  const title = directory
    ? 'Kênh học tập'
    : (group?.title ?? links.find(([path]) => pathname === path)?.[1] ?? 'Kênh học tập')
  const items = latest(editions).filter((e) =>
    channel ? e.channel === channel : e.kind === (podcast ? 'PODCAST' : 'STORY'),
  )
  const rows = items.filter((e) => (!level || level === e.cefr) && (!saved || e.bookmark))
  const history = editions.filter((e) => e.bookmark)
  return (
    <div className="learn">
      <header className="lr-heading">
        <h1>{title}</h1>
        <p>
          {group?.summary ??
            (personal
              ? 'Chỉnh sửa phụ đề riêng và mở lại các ấn bản đã đọc.'
              : directory
                ? 'Khám phá các kênh học tiếng Anh theo chủ đề.'
                : podcast
                  ? 'Nghe từng tập, theo dõi lời thoại hoặc phát cả danh sách.'
                  : 'Đọc theo trình độ, nghe từng đoạn và kiểm tra khả năng đọc hiểu.')}
        </p>
      </header>
      <nav aria-label="Thư viện đọc và nghe" className="lr-tools lr-tabs">
        {links.map(([to, name]) => (
          <NavLink key={to} to={to}>
            {name}
          </NavLink>
        ))}
      </nav>
      {directory ? (
        <div className="lr-grid">
          {channels.map((c) => (
            <Link className="lr-card" key={c.slug} to={'/community-lessons/channels/' + c.slug}>
              <div>
                <img src={cover(c.cover)} alt="" />
                <span>
                  <Radio />
                  {latest(editions).filter((e) => e.channel === c.slug).length} bài
                </span>
              </div>
              <section>
                <h3>{c.title}</h3>
                <p>{c.summary}</p>
                {c.youtube && <small>YouTube · {c.youtube}</small>}
              </section>
            </Link>
          ))}
        </div>
      ) : personal ? (
        <>
          <h2>Phụ đề cá nhân</h2>
          <div className="lr-list">
            {mine.map((m) => (
              <Link key={m.slug} to={'/my-lessons/' + m.slug + '/edit'}>
                <FilePenLine />
                <div>
                  <h3>{m.title}</h3>
                  <p>Riêng tư · Lần lưu {m.version}</p>
                </div>
                <ArrowRight />
              </Link>
            ))}
            {!mine.length && <p>Chọn một bài trong thư viện bên dưới để tạo bản phụ đề đầu tiên.</p>}
          </div>
          <h2>Ấn bản đã mở</h2>
          <div className="lr-list">
            {history.map((e) => (
              <Link key={e.id} to={link(e)}>
                <Bookmark />
                <div>
                  <h3>{e.title}</h3>
                  <p>
                    Bản {e.edition} {e.withdrawn ? '· Đã gỡ khỏi kệ' : ''} · Đoạn {e.bookmark?.paragraphId} ·{' '}
                    {clock(e.bookmark!.positionMs)}
                  </p>
                </div>
                <ArrowRight />
              </Link>
            ))}
            {!history.length && <p>Chưa có dấu trang.</p>}
          </div>
          <Catalog />
        </>
      ) : (
        <>
          <div className="lr-row">
            <div className="lr-tools">
              <select aria-label="Trình độ" value={level} onChange={(e) => filter(e.target.value)}>
                <option value="">Tất cả trình độ</option>
                {Array.from(new Set(items.map((i) => i.cefr)))
                  .sort()
                  .map((l) => (
                    <option key={l}>{l}</option>
                  ))}
              </select>
              <button aria-pressed={saved} onClick={() => toggle(!saved)}>
                <Bookmark />
                Đang học
              </button>
            </div>
            {group?.youtube && (
              <a
                className="lr-primary"
                href={'https://www.youtube.com/' + group.youtube}
                target="_blank"
                rel="noopener noreferrer"
              >
                Mở kênh YouTube
              </a>
            )}
            {podcast && (
              <Link to="/shorts" className="lr-primary">
                <Headphones />
                Nghe liên tục
              </Link>
            )}
          </div>
          <div className="lr-grid">
            {rows.map((item) => (
              <Work key={item.id} item={item} />
            ))}
            {!rows.length && <p>Chưa có bài phù hợp.</p>}
          </div>
          {channel && (
            <Link to="/community-lessons/channels" className="lr-back">
              <LibraryBig />
              Xem các kênh
            </Link>
          )}
          {channel === 'everyday' && <Catalog />}
        </>
      )}
    </div>
  )
}
function Catalog() {
  const { data, error } = useData<Schema['CatalogPage']>('/lessons')
  if (!data) return <Waiting error={error} />
  return (
    <>
      <h2>Tạo phụ đề từ thư viện</h2>
      <div className="lr-list">
        {data.items
          .filter((l) => !l.locked)
          .map((l) => (
            <Link key={l.slug} to={'/my-lessons/' + l.slug + '/edit'}>
              <strong>{l.cefr}</strong>
              <div>
                <h3>{l.title}</h3>
                <p>
                  {clock(l.durationMs)} · {l.segmentCount} câu
                </p>
              </div>
              <FilePenLine />
            </Link>
          ))}
      </div>
    </>
  )
}
