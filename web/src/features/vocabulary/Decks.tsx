import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  Coffee,
  Compass,
  GraduationCap,
  Layers,
  Mic,
  Plane,
  Plus,
  Search,
} from 'lucide-react'
import { vocabulary, type Deck } from '../../api/vocabulary'
import { useDeck, useDecks, useNotebook, useWordRefresh } from './hooks'
import { Dialog, SaveButton, Voice } from './DictionaryPopover'

const icons: Record<string, typeof Coffee> = {
  conversation: Coffee,
  travel: Plane,
  office: BriefcaseBusiness,
  commerce: Building2,
  academic: GraduationCap,
  campus: BookOpen,
  weekend: CalendarDays,
  speaking: Mic,
  'daily-picks': Compass,
}
function DeckTile({ deck: d }: { deck: Deck }) {
  const Icon = icons[d.slug] ?? Layers
  return (
    <Link to={'/vocabulary/' + d.slug} className="lx-panel lx-deck">
      <div className="lx-row">
        <span className="lx-art">
          <Icon size={25} />
        </span>
        <span className="lx-tag">
          {d.level} · {d.count} thẻ
        </span>
      </div>
      <h2>{d.title}</h2>
      <p lang="en">{d.sample.join(' · ')}</p>
      <div className="lx-row">
        <small>
          {d.saved
            ? d.saved + '/' + d.count + ' đã lưu'
            : d.mine
              ? 'Bộ của bạn'
              : d.visibility === 'COMMUNITY'
                ? 'Cộng đồng'
                : d.tag}
        </small>
        {d.due > 0 && <span className="lx-tag">{d.due} đến hạn</span>}
        <ArrowRight size={17} />
      </div>
    </Link>
  )
}

function Create({ close }: { close: () => void }) {
  const words = useNotebook()
  const refresh = useWordRefresh()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [level, setLevel] = useState('A2')
  const [shared, share] = useState(false)
  const [selected, choose] = useState<string[]>([])
  const [error, report] = useState('')
  const [busy, setBusy] = useState(false)
  const cards = words.data?.filter((c) => !shared || !c.sense.personal) ?? []
  return (
    <Dialog title="Tạo bộ thẻ" close={close}>
      <form
        className="lx-form"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          try {
            const data = await vocabulary.create({
              title,
              level,
              visibility: shared ? 'COMMUNITY' : 'PRIVATE',
              senseIds: selected,
            })
            await refresh()
            navigate('/vocabulary/' + data.deck.slug)
          } catch (e) {
            report((e as Error).message)
          } finally {
            setBusy(false)
          }
        }}
      >
        <label>
          Tên bộ thẻ
          <input
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ví dụ: Tiếng Anh cho chuyến đi"
          />
        </label>
        <label>
          Trình độ
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="lx-check">
          <input
            type="checkbox"
            checked={shared}
            onChange={(e) => {
              share(e.target.checked)
              choose([])
            }}
          />{' '}
          Chia sẻ với cộng đồng
        </label>
        {shared && (
          <small>
            Người khác chỉ thấy tên bộ thẻ và nghĩa công khai đã chọn. Ví dụ riêng từ bài học được giữ kín.
          </small>
        )}
        <strong>Chọn từ sổ tay · {selected.length}/100</strong>
        {words.isPending ? (
          'Đang tải…'
        ) : words.error ? (
          <p role="alert">{words.error.message}</p>
        ) : !cards.length ? (
          <Link className="lx-link" to="/dictionary">
            Chưa có từ phù hợp. Tra và lưu từ trước.
          </Link>
        ) : (
          <div className="lx-pick">
            {cards.map(({ sense: t }) => (
              <label className="lx-check" key={t.id}>
                <input
                  type="checkbox"
                  checked={selected.includes(t.id)}
                  disabled={selected.length >= 100 && !selected.includes(t.id)}
                  onChange={(e) =>
                    choose(e.target.checked ? [...selected, t.id] : selected.filter((id) => id !== t.id))
                  }
                />
                <b>{t.lemma}</b> {t.gloss}
              </label>
            ))}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="lx-btn main" disabled={busy || !selected.length || !title.trim()}>
          {shared ? 'Tạo và chia sẻ' : 'Tạo bộ riêng tư'}
        </button>
      </form>
    </Dialog>
  )
}

export function DeckLibrary({ community = false }: { community?: boolean }) {
  const query = useDecks()
  const [q, search] = useState('')
  const [filter, change] = useState('Tất cả')
  const [open, show] = useState(false)
  const options = community
    ? ['Tất cả', 'Đang học', 'Đã lưu', 'Của tôi']
    : ['Tất cả', 'A1 – A2', 'B1 – B2', 'IELTS', 'TOEIC', 'Của tôi']
  const decks = (query.data ?? []).filter((d) => {
    if (community && d.visibility !== 'COMMUNITY') return false
    if (![d.title, d.tag, ...d.sample].join(' ').toLowerCase().includes(q.trim().toLowerCase())) return false
    if (filter === 'Của tôi') return d.mine
    if (filter === 'Đang học') return d.saved > 0
    if (filter === 'Đã lưu') return d.saved === d.count
    return filter === 'Tất cả' || filter.includes(d.level) || d.tag === filter
  })
  return (
    <>
      <div className="lx-row">
        <h2>{community ? 'Bộ thẻ cộng đồng' : 'Bộ thẻ theo chủ đề'}</h2>
        <button className="lx-btn" onClick={() => show(true)}>
          <Plus size={16} />
          Tạo bộ thẻ
        </button>
      </div>
      <div className="lx-tools">
        <label className="lx-search">
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm bộ thẻ"
            placeholder="Tìm chủ đề, bộ thẻ…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="lx-chips">
          {options.map((opt) => (
            <button key={opt} aria-pressed={filter === opt} onClick={() => change(opt)}>
              {opt}
            </button>
          ))}
        </div>
      </div>
      {query.isPending ? (
        <p role="status">Đang tải các bộ thẻ…</p>
      ) : query.error ? (
        <p role="alert">
          {query.error.message} <button onClick={() => void query.refetch()}>Thử lại</button>
        </p>
      ) : decks.length ? (
        <div className="lx-grid">
          {decks.map((d) => (
            <DeckTile key={d.slug} deck={d} />
          ))}
        </div>
      ) : (
        <div className="lx-panel lx-empty">
          <h3>Chưa tìm thấy bộ thẻ phù hợp</h3>
          <button
            className="lx-btn"
            onClick={() => {
              change('Tất cả')
              search('')
            }}
          >
            Bỏ bộ lọc
          </button>
        </div>
      )}
      {open && <Create close={() => show(false)} />}
    </>
  )
}

export function DeckView({ slug }: { slug: string }) {
  const query = useDeck(slug)
  const refresh = useWordRefresh()
  const [busy, work] = useState(false)
  const [error, report] = useState('')
  if (query.isPending) return <p role="status">Đang tải bộ thẻ…</p>
  if (query.isError)
    return (
      <p role="alert">
        {query.error.message} <Link to="/vocabulary">Về thư viện</Link>
      </p>
    )
  const { deck, groups } = query.data
  async function saveAll() {
    work(true)
    report('')
    try {
      await vocabulary.enroll(slug)
      await refresh()
    } catch (e) {
      report((e as Error).message)
    } finally {
      work(false)
    }
  }
  return (
    <>
      <section className="lx-panel lx-row lx-deck-head">
        <div>
          <small>
            {deck.level} · {groups.length} nhóm · {deck.count} thẻ
          </small>
          <h2>{deck.title}</h2>
          <p>
            Đã lưu {deck.saved}/{deck.count} từ · {deck.due} thẻ đến hạn
          </p>
        </div>
        {deck.saved === deck.count ? (
          <Link className="lx-btn main" to="/review">
            <Check size={17} />
            Đã lưu · Ôn tập
          </Link>
        ) : (
          <button disabled={busy} className="lx-btn main" onClick={() => void saveAll()}>
            <Plus size={16} />
            Lưu cả bộ
          </button>
        )}
      </section>
      {error && <p role="alert">{error}</p>}
      {groups.map((g) => (
        <section key={g.id} className="lx-panel lx-group">
          <div className="lx-row">
            <h2>{g.title}</h2>
            <small>{g.senses.length} từ</small>
          </div>
          {g.senses.map((t) => (
            <div className="lx-item" key={t.id}>
              <div>
                <Link lang="en" to={'/dictionary?q=' + encodeURIComponent(t.lemma)}>
                  {t.lemma}
                </Link>
                <Voice sense={t} />
              </div>
              <div>
                <b>{t.gloss}</b>
                <p lang="en">{t.examples[0]}</p>
              </div>
              <SaveButton sense={t} />
            </div>
          ))}
        </section>
      ))}
    </>
  )
}
