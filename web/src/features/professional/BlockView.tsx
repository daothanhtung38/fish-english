import type { CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Brand } from '../../shared/Brand'
import { label, normalize, photo, pathFor, screens, type Block } from './screens'
import { useSession, useSamples } from './Session'

function appearance(n: Block): CSSProperties {
  const g = n.gradient
  return {
    backgroundColor: n.bg,
    color: n.col,
    borderRadius: n.r,
    boxShadow: n.border ? 'inset 0 0 0 1px ' + n.border : undefined,
    opacity: n.opacity,
    backgroundImage: n.pic
      ? 'url(' + photo(n.pic) + ')'
      : g
        ? 'linear-gradient(to ' +
          g.dir +
          ', ' +
          g.stops
            .map(
              ([p, a]) =>
                g.colour +
                Math.round(a * 255)
                  .toString(16)
                  .padStart(2, '0') +
                ' ' +
                p * 100 +
                '%',
            )
            .join(',') +
          ')'
        : undefined,
    fontSize: n.size,
    fontWeight: n.weight,
    lineHeight: n.line ? n.line + 'px' : undefined,
    textAlign: n.align,
  }
}
function Glyph({ icon }: { icon: string }) {
  return (
    <svg aria-hidden="true" className="pro-glyph">
      <use href={'/assets/professional/icons.svg#' + icon.replace('@', 'art-')} />
    </svg>
  )
}
function Field({ node: n, large }: { node: Block; large: boolean }) {
  const ctx = useSession()
  const navigate = useNavigate()
  const sample = n.children?.find((x) => x.type === 'text')?.text || ''
  const name = large ? n.name || 'Nội dung' : sample
  const search = name.startsWith('Tìm')
  const predefined = large ? ctx.id !== 'compose' : ['edit', 'newWord', 'room', 'dict'].includes(ctx.id)
  const value = search ? ctx.query : (ctx.fields[name] ?? (predefined ? sample : ''))
  const icon = large ? undefined : n.children?.find((x) => x.ic)?.ic
  const multi = large || n.h > 85
  const props = {
    'aria-label': name,
    placeholder: large ? (n.name === 'Câu trả lời' ? 'Gõ câu vừa nghe…' : 'Viết nội dung của bạn…') : sample,
    value,
    maxLength: multi ? 5000 : 512,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (search) ctx.setQuery(e.target.value)
      else ctx.change(name, e.target.value)
    },
  }
  return (
    <div className={'pro-field' + (large ? ' pro-large' : '')}>
      {icon && <Glyph icon={icon} />}
      {multi ? (
        <textarea {...props} />
      ) : (
        <input
          {...props}
          type={search ? 'search' : name.includes('Mật khẩu') ? 'password' : 'text'}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            if (ctx.id === 'mobExplore') navigate('/topics?q=' + encodeURIComponent(value))
            if (ctx.id === 'dict') ctx.setTerm(value.trim() || 'window')
            if (name.startsWith('Soạn tin'))
              ctx.action({ type: 'button', text: 'Gửi', x: 0, y: 0, w: 0, h: 0 }, '')
            if (n.to === 'won') ctx.action(n, '')
          }}
        />
      )}
      {large && n.h > 130 && (
        <small>
          {value.trim().split(/\s+/).filter(Boolean).length} từ　 •　 {value.length} ký tự
        </small>
      )}
    </div>
  )
}
function actionLabel(n: Block) {
  const name = n.name || ''
  const icons: Record<string, string> = {
    x: 'Đóng',
    bookmark: 'Lưu',
    play: 'Phát',
    'volume-2': 'Nghe phát âm',
    'arrow-right': 'Đi tiếp',
    'skip-forward': 'Câu sau',
    'skip-back': 'Câu trước',
    'rotate-ccw': 'Nghe lại',
    ellipsis: 'Tùy chọn',
    star: 'Chọn sao',
  }
  if (n.ic) return icons[n.ic] || screens[n.to || '']?.title || n.ic
  if (n.type === 'button' || n.type === 'text') return label(n)
  if (n.type === 'image') return label(n) || screens[n.to || '']?.title || name
  return name.replace(/^Mục \/ /, '') || label(n)
}
function isField(n: Block, id: string) {
  if (n.type !== 'input') return false
  const text = label(n)
  return !(
    /^(Trình độ|Thời lượng|Bộ lọc|Mọi trình độ|Phổ biến nhất|Ngôn ngữ bản dịch|Microphone)/.test(text) ||
    id === 'mode'
  )
}
export function Part({
  node: n,
  parent,
  flow = false,
  group = 'root',
}: {
  node: Block
  parent: number
  flow?: boolean
  group?: string
}) {
  const ctx = useSession(),
    store = useSamples()
  const { id, picks } = ctx
  const text = label(n).trim(),
    name = n.name || ''
  if (ctx.query && n.type === 'row' && !normalize(text).includes(normalize(ctx.query))) return null
  if (id === 'compose' && n.text?.startsWith('Bạn muốn chia sẻ')) return null
  if (
    id === 'story' &&
    Object.values(picks).includes('Chỉ tiếng Anh') &&
    n.type === 'text' &&
    n.col === '#607482' &&
    n.w > 250
  )
    return null
  const style: CSSProperties = appearance(n)
  if (flow) {
    style.height = n.h
    style.width = '100%'
  } else {
    style.position = 'absolute'
    style.top = n.y
    style.height = n.h
    style.left = (n.x / parent) * 100 + '%'
    style.width = (n.w / parent) * 100 + '%'
  }
  const large =
    (name === 'Bài viết' && id !== 'mobCommunity') ||
    (name === 'Câu trả lời' && ['listenActive', 'mobListen'].includes(id)) ||
    name === 'Soạn bài' ||
    (name === 'Trình soạn thảo' && id === 'mobWrite')
  const field = isField(n, id) || large
  const isChoice = n.type === 'choice',
    isButton = n.type === 'button'
  const isRating = n.ic === 'star' && id === 'reviewForm'
  const isSpeak = (n.type === 'symbol' && name.includes('volume-2')) || n.ic === 'volume-2'
  const hasAction = !!n.to || isButton || isChoice || isRating || isSpeak
  const key = group + '-' + n.y
  const isFilter =
    ['vocab', 'channels', 'tags', 'decks', 'grammar', 'mine', 'notebook', 'deck'].includes(id) &&
    isButton &&
    n.y > 60 &&
    flow
  const levelTab = id === 'path' && isButton && n.y > 60
  const selected = levelTab
    ? text.startsWith(ctx.level)
    : isChoice
      ? picks.answer === name
      : isRating
        ? n.x <= Number(picks.rating)
        : isFilter && picks.filter
          ? picks.filter === text
          : picks[key] === text
  const override =
    levelTab || (isChoice ? !!picks.answer : isFilter ? !!picks.filter : isButton && !!picks[key])
  if (override) {
    style.backgroundColor = selected ? (isChoice ? '#e4eff1' : '#1d4060') : '#fff'
    style.boxShadow = 'inset 0 0 0 1px ' + (selected ? '#1d4060' : '#dce4e6')
  }
  if (isRating && picks.rating) style.color = selected ? '#df8710' : '#a2b4b7'
  const clickable = hasAction && !field
  const isLargePanel = n.w >= 480 && n.h >= 130 && !n.pic && !large && !['shade', 'input'].includes(n.type)
  const classes = [
    id === 'mobHome' && n.pic === 'tea' ? 'reference-hero' : '',
    'pro-piece',
    levelTab ? 'level-tab' : '',
    n.type === 'image' && flow && n.w > 480 ? 'feature-photo' : '',
    n.w > 440 && n.h < 105 && n.h > 56 && n.children?.some((x) => x.ic === 'chevron-right')
      ? 'flex-row-link'
      : '',
    'pro-' + n.type,
    flow ? 'pro-flow' : '',
    isLargePanel ? 'pro-reflow' : '',
    clickable ? 'pro-press' : '',
    selected ? 'is-selected' : '',
    override ? 'pro-override' : '',
    field ? 'has-field' : '',
    n.w < 34 && n.h < 34 ? 'is-tiny' : '',
    n.type === 'text' && (n.size || 0) >= 18 ? 'pro-title' : '',
  ].join(' ')
  const action = () => ctx.action(n, key)
  const navTarget =
    n.to &&
    n.to !== id &&
    screens[n.to]?.kind !== 'dialog' &&
    !ctx.close &&
    !isFilter &&
    !levelTab &&
    !isChoice &&
    !isSpeak &&
    !['dict', 'contact'].includes(id) &&
    !['Phát', 'Điều khiển phát'].includes(name)
  let display = ctx.display(n.text || '')
  if (id === 'quiz' && display === 'Chính xác!' && picks.answer && picks.answer !== 'Đáp án We')
    display = 'Thử lại nhé'
  if (
    ['chat', 'mobChat'].includes(id) &&
    name === 'Tin nhắn' &&
    n.bg === '#1d4060' &&
    store?.data.messages.length
  ) {
    display = store.data.messages.at(-1)!.slice(0, 36)
  }
  const desc = actionLabel(n)
  if (id === 'grammar' && n.text?.startsWith('A1    /') && picks.filter)
    display = picks.filter + '    /    Nền tảng câu'
  return (
    <div
      className={classes}
      style={style}
      data-label={n.name}
      data-width={n.w}
      title={n.text && display !== n.text ? display : undefined}
    >
      {name === 'Fish English' ? (
        <Brand />
      ) : field ? (
        <Field node={n} large={large} />
      ) : (
        <>
          {clickable &&
            (navTarget ? (
              <Link className="pro-hit" to={pathFor(n.to!)} aria-label={desc} />
            ) : (
              <button
                className="pro-hit"
                type="button"
                onClick={action}
                aria-label={desc}
                aria-pressed={isChoice || isRating ? selected : undefined}
              />
            ))}
          {n.ic ? (
            <Glyph icon={n.ic} />
          ) : display ? (
            <span>{display}</span>
          ) : (
            n.children?.map((child, i) => <Part key={i} node={child} group={key + '-' + n.x} parent={n.w} />)
          )}
        </>
      )}
    </div>
  )
}
