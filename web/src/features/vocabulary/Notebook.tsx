import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ChevronDown, Plus, Search } from 'lucide-react'
import { useAuth } from '../auth'
import { vocabulary } from '../../api/vocabulary'
import { useNotebook, useDecks, useWordRefresh, dateLabel } from './hooks'
import { Dialog, Voice, WordResults } from './DictionaryPopover'

function NewWord({ close, params }: { close: () => void; params: URLSearchParams }) {
  const [lemma, word] = useState(params.get('word') ?? '')
  const [gloss, meaning] = useState('')
  const [example, setExample] = useState('')
  const [deckSlug, deck] = useState('')
  const [error, report] = useState('')
  const [busy, setBusy] = useState(false)
  const decks = useDecks()
  const refresh = useWordRefresh()
  const segment = params.get('segment')
  return (
    <Dialog title="Thêm vào sổ tay" close={close}>
      <form
        className="lx-form"
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy) return
          setBusy(true)
          try {
            await vocabulary.manual({
              lemma,
              gloss,
              example,
              deckSlug,
              ...(segment ? { segmentId: segment, tokenIndex: Number(params.get('token')) } : {}),
            })
            await refresh()
            close()
          } catch (e) {
            report((e as Error).message)
          } finally {
            setBusy(false)
          }
        }}
      >
        <p>Từ mới sẽ xuất hiện ngay trong lịch ôn của bạn.</p>
        <label>
          Từ hoặc cụm từ
          <input
            lang="en"
            placeholder="by the window"
            autoFocus
            required
            maxLength={120}
            readOnly={!!segment}
            value={lemma}
            onChange={(e) => word(e.target.value)}
          />
        </label>
        <label>
          Nghĩa tiếng Việt
          <input
            required
            placeholder="bên cửa sổ"
            maxLength={500}
            value={gloss}
            onChange={(e) => meaning(e.target.value)}
          />
        </label>
        <label>
          Câu ví dụ
          <textarea
            lang="en"
            placeholder="Could we sit by the window?"
            maxLength={1000}
            value={example}
            onChange={(e) => setExample(e.target.value)}
          />
        </label>
        <label>
          Bộ thẻ
          <select value={deckSlug} onChange={(e) => deck(e.target.value)}>
            <option value="">Sổ tay của tôi</option>
            {decks.data
              ?.filter((d) => d.mine && d.visibility === 'PRIVATE')
              .map((d) => (
                <option value={d.slug} key={d.slug}>
                  {d.title}
                </option>
              ))}
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="lx-btn main" disabled={busy || !lemma.trim() || !gloss.trim()}>
          Lưu từ
        </button>
      </form>
    </Dialog>
  )
}

export function Notebook() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const query = useNotebook()
  const [q, search] = useState('')
  const [filter, choose] = useState('Tất cả')
  const all = query.data ?? []
  const options = ['Tất cả', 'Đến hạn', 'Từ bài học', 'Tự thêm']
  const cards = all.filter((c) => {
    if (filter === 'Đến hạn' && !c.due) return false
    if (filter === 'Từ bài học' && !c.contexts.length) return false
    if (filter === 'Tự thêm' && !c.sense.personal) return false
    return [c.sense.lemma, c.sense.gloss, ...c.contexts.map((x) => x.excerpt)]
      .join(' ')
      .toLowerCase()
      .includes(q.toLowerCase().trim())
  })
  return (
    <>
      <div className="lx-row">
        <h2>
          Sổ tay của tôi <small>· {all.length} nghĩa</small>
        </h2>
        <button className="lx-btn main" onClick={() => setParams({ dialog: 'newWord' })}>
          <Plus size={16} />
          Thêm từ mới
        </button>
      </div>
      <div className="lx-tools">
        <label className="lx-search">
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm từ đã lưu"
            placeholder="Tìm từ, nghĩa hoặc câu ví dụ…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="lx-chips">
          {options.map((x) => (
            <button key={x} aria-pressed={filter === x} onClick={() => choose(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>
      <section className="lx-panel lx-group" data-testid="saved-words">
        {query.isPending ? (
          <p role="status">Đang mở sổ tay…</p>
        ) : query.error ? (
          <p role="alert">
            {query.error.message} <button onClick={() => void query.refetch()}>Thử lại</button>
          </p>
        ) : !cards.length ? (
          <div className="lx-empty">
            <h3>{all.length ? 'Không có từ phù hợp' : 'Sổ tay đang trống'}</h3>
            <p>Chọn một từ trong lời thoại hoặc tra từ điển để lưu nghĩa bạn cần.</p>
            <Link className="lx-btn" to="/dictionary">
              Tra từ điển <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          cards.map((c) => (
            <article key={c.id} className="lx-item">
              <div>
                <Link to={'/dictionary?q=' + encodeURIComponent(c.sense.lemma)} lang="en">
                  {c.sense.lemma}
                </Link>
                <Voice sense={c.sense} />
              </div>
              <div>
                <b>{c.sense.gloss}</b>
                <p lang="en">{c.sense.examples[0]}</p>
                {c.contexts.length > 0 && (
                  <details>
                    <summary>
                      {c.contexts.length} ngữ cảnh <ChevronDown size={15} />
                    </summary>
                    {c.contexts.map((x) => (
                      <blockquote key={x.segmentId + x.tokenIndex}>
                        <small>{x.lesson}</small>
                        <div lang="en">{x.excerpt}</div>
                      </blockquote>
                    ))}
                  </details>
                )}
              </div>
              {c.due ? (
                <Link className="lx-tag" to="/review/cards">
                  Đến hạn
                </Link>
              ) : (
                <small>
                  Ôn tiếp
                  <br />
                  {dateLabel(c.dueAt, user!.preferences.timezone)}
                </small>
              )}
            </article>
          ))
        )}
      </section>
      {params.get('dialog') === 'newWord' && (
        <NewWord
          params={params}
          close={() => {
            search('')
            choose('Tất cả')
            setParams({}, { replace: true })
          }}
        />
      )}
    </>
  )
}

export function Dictionary() {
  const [params, setParams] = useSearchParams()
  const term = params.get('q')?.trim() || 'window'
  return (
    <section className="lx-panel lx-dictionary">
      <h2>Tra từ và cụm từ</h2>
      <form
        key={term}
        className="lx-tools"
        onSubmit={(e) => {
          e.preventDefault()
          const q = String(new FormData(e.currentTarget).get('term')).trim()
          if (q) setParams({ q })
        }}
      >
        <label className="lx-search">
          <Search size={18} />
          <input
            name="term"
            aria-label="Từ hoặc cụm từ"
            placeholder="Nhập từ tiếng Anh…"
            defaultValue={term}
            maxLength={120}
            required
          />
        </label>
        <button className="lx-btn main">Tra nghĩa</button>
      </form>
      <div className="lx-chips">
        {['window', 'bank', 'book', 'receipt', 'by the window'].map((x) => (
          <button key={x} onClick={() => setParams({ q: x })} aria-pressed={term === x}>
            {x}
          </button>
        ))}
      </div>
      <WordResults key={term} term={term} />
    </section>
  )
}
