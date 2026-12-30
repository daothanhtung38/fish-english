import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Volume2, Search, Plus } from 'lucide-react'
import { Part } from './BlockView'
import { label, normalize, pageList, pathFor, type Block } from './screens'
import { speak, useSamples, useSession, vocabulary } from './Session'

/** Split overlapping vertical spans into rows and then independent grid columns.
 * Panels keep the illustration and typography of the supplied design. */
function groups(nodes: Block[], axis: 'x' | 'y') {
  const sorted = [...nodes].sort((a, b) => a[axis] - b[axis])
  const result: Block[][] = []
  let end = -Infinity
  for (const n of sorted) {
    if (n[axis] >= end - 1) result.push([])
    result.at(-1)!.push(n)
    end = Math.max(end, n[axis] + (axis === 'x' ? n.w : n.h))
  }
  return result
}
const top = (ns: Block[]) => Math.min(...ns.map((n) => n.y))
const bottom = (ns: Block[]) => Math.max(...ns.map((n) => n.y + n.h))
function matches(n: Block, q: string, filter?: string) {
  const t = normalize(label(n))
  if (q && !t.includes(normalize(q))) return false
  if (!filter || filter === 'Tất cả') return true
  switch (filter) {
    case 'A1 – A2':
      return /a1|a2|du lich|giao tiep/.test(t)
    case 'B1 – B2':
      return /cum dong tu|ielts|toeic/.test(t)
    default:
      return t.includes(normalize(filter))
  }
}
function Words({ table }: { table: Block }) {
  const ctx = useSession(),
    { data } = useSamples()
  const rows = groups(
    (table.children || []).filter((x) => x.y > 60 && x.type !== 'divider'),
    'y',
  )
  const entries = [
    ...data.words.map((x) => [x.word, '', x.meaning, 'Từ mới']),
    ...rows.map((row) => row.map(label).filter(Boolean)),
  ].filter(
    (row) =>
      row.length > 2 &&
      matches({ x: 0, y: 0, w: 0, h: 0, text: row.join(' '), type: 'text' }, ctx.query, ctx.picks.filter),
  )
  return (
    <section className="word-table">
      <div className="word-head">
        <span>Từ / Cụm từ</span>
        <span>Phiên âm</span>
        <span>Nghĩa tiếng Việt</span>
        <span>Mức nhớ</span>
      </div>
      {entries.map(([word, ipa, meaning, state], i) => (
        <div key={i}>
          <span>
            <button type="button" aria-label={'Nghe ' + word} onClick={() => speak(word)}>
              <Volume2 size={18} />
            </button>
            <Link to="/dictionary">{word}</Link>
          </span>
          <span>{ipa}</span>
          <span>{meaning}</span>
          <span>
            <b>{state}</b>
            <Link to={pathFor('newWord')} aria-label="Thêm từ">
              <Plus size={17} />
            </Link>
          </span>
        </div>
      ))}
      {!entries.length && <p className="sample-empty">Chưa có từ phù hợp. Hãy thử một từ khóa khác.</p>}
    </section>
  )
}
function Definition() {
  const ctx = useSession()
  const match = vocabulary.find(([word]) => normalize(word) === normalize(ctx.term))
  return (
    <section className="sample-definition">
      <h2>{ctx.term}</h2>
      {match ? (
        <>
          <p>{match[1]}</p>
          <p lang="en">{match[2]}</p>
          <button className="btn secondary" onClick={() => speak(match[0])}>
            <Volume2 size={16} /> Nghe phát âm
          </button>
          <button
            className="btn primary"
            onClick={() =>
              ctx.action({ type: 'button', text: 'Lưu từ', to: 'notebook', x: 0, y: 0, w: 0, h: 0 }, '')
            }
          >
            Lưu từ
          </button>
        </>
      ) : (
        <p>Từ này chưa có trong từ điển mẫu.</p>
      )}
      <div>
        {vocabulary.map(([word]) => (
          <button
            key={word}
            onClick={() => {
              ctx.change('window', word)
              ctx.setTerm(word)
            }}
          >
            {word}
          </button>
        ))}
      </div>
    </section>
  )
}
function Cell({ n }: { n: Block }) {
  const ctx = useSession()
  if ((ctx.id === 'deck' || ctx.id === 'notebook') && n.w > 1000 && n.h > 200) return <Words table={n} />
  if (ctx.id === 'dict' && n.name === 'Các nghĩa' && normalize(ctx.term) !== 'window') return <Definition />
  return <Part node={n} parent={n.w} flow />
}
function Band({ nodes }: { nodes: Block[] }) {
  const row = nodes.slice().sort((a, b) => a.x - b.x)
  const controls = row.every((n) => n.h <= 60)
  const chips = controls && row.every((n) => ['input', 'button'].includes(n.type))
  if ((controls && row.length > 1) || chips) {
    return (
      <div className={'pro-toolbar' + (chips ? '' : ' pro-subtitle')}>
        {row.map((n, i) => (
          <div
            key={i}
            style={{
              width: n.type === 'text' ? 'auto' : n.w,
              marginLeft: i && n.x - row[i - 1].x - row[i - 1].w > 55 ? 'auto' : undefined,
              flexGrow: (n.type === 'text' && i === 0) || n.w > 700 ? 1 : 0,
            }}
          >
            <Cell n={n} />
          </div>
        ))}
      </div>
    )
  }
  const columns = groups(row, 'x')
  if (columns.length === 1 && row.length > 1) {
    const left = Math.min(...row.map((n) => n.x))
    return (
      <Cell
        n={{
          type: 'block',
          x: 0,
          y: 0,
          w: Math.max(...row.map((n) => n.x + n.w)) - left,
          h: bottom(row) - top(row),
          children: row.map((n) => ({ ...n, x: n.x - left, y: n.y - top(row) })),
        }}
      />
    )
  }
  const cards =
    row[0].w < 500 &&
    columns.length >= 2 &&
    row.every((n) => n.w === row[0].w) &&
    row.length === columns.length
  const sizes = columns.map((c) => Math.max(...c.map((n) => n.w)))
  const css: CSSProperties = { gridTemplateColumns: sizes.map((w) => 'minmax(0,' + w + 'fr)').join(' ') }
  if (columns.length === 1 && row.length === 1 && row[0].x > 95 && row[0].w < 1000) css.maxWidth = row[0].w
  return (
    <div className={'pro-grid' + (cards ? ' pro-cards pro-count-' + row.length : '')} style={css}>
      {columns.map((col, i) => {
        const rows = groups(col, 'y')
        return (
          <div key={i} className="pro-column">
            {rows.map((ns, k) => {
              const gap = k ? Math.min(36, Math.max(10, top(ns) - bottom(rows[k - 1]))) : 0
              return (
                <div key={k} style={{ marginTop: gap }}>
                  {ns.length === 1 ? <Cell n={ns[0]} /> : <Band nodes={ns} />}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
export function Sections({ blocks }: { blocks: Block[] }) {
  const { id, picks, query } = useSession()
  const bands = groups(blocks, 'y')
  const isCollection = [
    'vocab',
    'tags',
    'channels',
    'decks',
    'ugc',
    'topic',
    'channel',
    'tagPage',
    'exams',
    'ielts',
  ].includes(id)
  const isCard = (ns: Block[]) => isCollection && ns.length === 3 && ns[0].h > 120
  const cards = bands.filter(isCard).flat()
  const found = cards.filter((n) => matches(n, query, picks.filter))
  return (
    <div className="pro-bands">
      {bands.map((ns, i) => {
        if (isCard(ns) && ns[0] !== cards[0]) return null
        const gap = i ? Math.min(44, Math.max(12, top(ns) - bottom(bands[i - 1]))) : 0
        return (
          <div key={i} style={{ marginTop: gap }}>
            {isCard(ns) ? (
              found.length ? (
                <div className="pro-grid pro-cards pro-count-3">
                  {found.map((n, j) => (
                    <Cell n={n} key={j} />
                  ))}
                </div>
              ) : (
                <p className="sample-empty">Chưa có kết quả phù hợp. Thử chọn Tất cả hoặc đổi từ khóa.</p>
              )
            ) : (
              <Band nodes={ns} />
            )}
          </div>
        )
      })}
    </div>
  )
}
export function Directory() {
  const [q, setQ] = useState('')
  const list = pageList.filter(
    ([id, s]) =>
      !['mobile'].includes(s.kind) && normalize(s.title + ' ' + id + ' ' + s.path).includes(normalize(q)),
  )
  return (
    <section className="pro-directory">
      <h2>Tìm trang và tính năng</h2>
      <label>
        <Search size={18} />
        <input
          type="search"
          placeholder="Tìm bài học, trò chơi, cài đặt…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <div>
        {list.map(([id, s]) => (
          <Link to={s.path} key={id}>
            {s.title}
            <ArrowUpRight size={15} />
          </Link>
        ))}
      </div>
    </section>
  )
}
