import { useContext, useRef, useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ChevronLeft, Pause, Check, ArrowRight } from 'lucide-react'
import { Brand } from '../../shared/Brand'
import { Part } from './BlockView'
import { Directory, Sections } from './Layout'
import { PublicShell } from './PublicShell'
import { PageContext, usePage, useSamples } from './Session'
import { pathFor, phoneFor, screens, usePhone, type ScreenData, type Block } from './screens'

const fixtures = import.meta.glob<ScreenData>('./data/*.json', { import: 'default' })
function Phone({ data }: { data: ScreenData }) {
  const nodes = data.blocks
  const y = Math.min(...nodes.map((n) => n.y))
  const h = Math.max(...nodes.map((n) => n.y + n.h)) - y
  return (
    <section className="phone-screen">
      <h1 className="sr-only">{data.title}</h1>
      <div className="phone-content" style={{ height: h }}>
        {nodes.map((n, i) => (
          <Part key={i} node={{ ...n, x: n.x - 20, y: n.y - y }} parent={350} />
        ))}
      </div>
    </section>
  )
}
function Verification() {
  const [pin, setPin] = useState(''),
    [message, setMessage] = useState('')
  return (
    <div className="sample-otp">
      <h1>Kiểm tra email</h1>
      <p>Dùng mã mẫu 250811 để xem bước xác nhận. Không có email nào được gửi.</p>
      <input
        aria-label="Mã xác minh"
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
        autoComplete="one-time-code"
        inputMode="numeric"
      />
      <button
        className="btn primary"
        onClick={() =>
          setMessage(pin === '250811' ? 'Đã xác nhận mã mẫu.' : 'Mã chưa đúng. Vui lòng thử lại.')
        }
      >
        Xác nhận mã
      </button>
      <p role="status">{message}</p>
      <Link to="/login">Về đăng nhập</Link>
    </div>
  )
}
function Exam({ data }: { data: ScreenData }) {
  return (
    <main className="exam-workspace">
      <header>
        <Brand />
        <h1>{data.id === 'examRead' ? 'TOEIC Test 01 · Reading' : 'TOEIC Test 01 · Part 3'}</h1>
        <span>01:36:24</span>
        <Link to="?dialog=pause" className="btn secondary">
          <Pause size={16} />
          Tạm dừng
        </Link>
        <Link to="?dialog=submit" className="btn primary">
          <Check size={16} />
          Nộp bài
        </Link>
      </header>
      <Sections blocks={data.blocks.slice(1)} />
    </main>
  )
}
function Dialog({ data, close }: { data: ScreenData; close: () => void }) {
  const ctx = useContext(PageContext)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      className="pro-dialog"
      aria-label={data.title}
      ref={dialog}
      style={{ width: data.width }}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="dialog-canvas" style={{ height: data.height }}>
        {data.blocks.map((n, i) => (
          <Part key={i} node={n} parent={data.width} />
        ))}
      </div>
      {ctx?.notice && (
        <div className="sample-notice" role="status">
          {ctx?.notice}
        </div>
      )}
      <p className="dialog-caption">Bản mô phỏng · Không gửi dữ liệu ra ngoài</p>
    </dialog>
  )
}
function Activity({ id }: { id: string }) {
  const store = useSamples()?.data
  if (!store) return null
  const value =
    id === 'post' || id === 'community'
      ? store.post
      : id === 'feedback'
        ? store.review
        : id === 'listenActive'
          ? store.notes
          : null
  if (!value) return null
  return (
    <p className="sample-record">
      <strong>
        {id === 'listenActive' ? 'Ghi chú' : id === 'feedback' ? 'Đánh giá của bạn' : 'Bài viết của bạn'}
      </strong>
      　{value}
    </p>
  )
}
function Heading({ blocks }: { blocks: Block[] }) {
  return (
    <div className="pro-heading">
      <div>
        <PartTitle block={blocks[0]} />
        <PartTitle block={blocks[1]} secondary />
      </div>
      <div>
        <Part node={{ ...blocks[2], h: 40 }} parent={blocks[2].w} flow />
      </div>
    </div>
  )
}
function PartTitle({ block, secondary = false }: { block: Block; secondary?: boolean }) {
  const { display } = useContext(PageContext)!
  return secondary ? <p>{display(block.text || '')}</p> : <h1>{display(block.text || '')}</h1>
}

function Screen({ data, close }: { data: ScreenData; close?: () => void }) {
  const { id, blocks } = data,
    kind = screens[id].kind
  const ctx = usePage(id, close)
  const samples = useSamples()
  const chat = ['chat', 'mobChat', 'call'].includes(id)
  const showDemo = [
    'pay',
    'price',
    'voice',
    'call',
    'mobVoice',
    'chat',
    'mobChat',
    'written',
    'examResult',
    'community',
    'feedback',
    'shop',
    'progress',
    'history',
    'reward',
    'rank',
  ].includes(id)
  const screen =
    kind === 'dialog' && close ? (
      <Dialog data={data} close={close} />
    ) : kind === 'mobile' ? (
      <>
        <Phone data={data} />
        <MobileLinks id={Object.keys(phoneFor).find((k) => phoneFor[k] === id) || id} />
      </>
    ) : kind === 'exam' ? (
      <Exam data={data} />
    ) : kind === 'public' ? (
      <PublicShell>
        {id === 'otp' ? (
          <Verification />
        ) : (
          <div className="public-page">
            <h1 className="sr-only">{data.title}</h1>
            <Sections blocks={blocks} />
          </div>
        )}
      </PublicShell>
    ) : (
      <div className="pro-detail">
        <Heading blocks={blocks} />
        <Activity id={id} />
        <Sections blocks={blocks.slice(3)} />
        {id === 'menu' && <Directory />}
        {id === 'path' && (
          <Link className="pro-text-link" to="/settings">
            Cài đặt mục tiêu <ArrowRight size={16} />
          </Link>
        )}
      </div>
    )
  return (
    <PageContext.Provider value={ctx}>
      <div className={'professional pro-screen-' + id} data-screen={id}>
        {screen}
        {chat && samples.data.messages.length > 0 && (
          <div className="sample-record">
            {samples.data.messages.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>
        )}
        {showDemo && (
          <p className="demo-caption">Dữ liệu mẫu · Các thao tác chỉ được mô phỏng trong phiên này.</p>
        )}
        {!close && ctx.notice && (
          <div className="sample-notice" role="status">
            {ctx.notice}
          </div>
        )}
      </div>
    </PageContext.Provider>
  )
}
export function Professional({
  id,
  close,
  exact = false,
}: {
  id: string
  close?: () => void
  exact?: boolean
}) {
  const phone = usePhone()
  const key = phone && !exact && phoneFor[id] ? phoneFor[id] : id
  const result = useQuery({
    queryKey: ['professional', key],
    queryFn: () => fixtures['./data/' + key + '.json'](),
    staleTime: Infinity,
  })
  if (result.isError)
    return (
      <div role="alert" className="sample-empty">
        Không mở được trang. <button onClick={() => void result.refetch()}>Thử lại</button>
      </div>
    )
  if (!result.data)
    return (
      <div role="status" className="sample-empty">
        Đang mở trang…
      </div>
    )
  return <Screen key={key} data={result.data} close={close} />
}
export function DialogOutlet() {
  const location = useLocation(),
    nav = useNavigate()
  const params = new URLSearchParams(location.search)
  const id = params.get('dialog')
  if (!id || !Object.hasOwn(screens, id) || screens[id]?.kind !== 'dialog') return null
  function close() {
    params.delete('dialog')
    nav({ pathname: location.pathname, search: params.toString() }, { replace: true })
  }
  return <Professional key={id} id={id} close={close} />
}
export function MobileLinks({ id }: { id: string }) {
  if (id === 'community')
    return (
      <Link className="pro-text-link" to={pathFor('compose')}>
        Viết bài mới <ArrowRight size={16} />
      </Link>
    )
  if (id === 'path')
    return (
      <Link className="pro-text-link" to="/onboarding">
        <ChevronLeft size={16} /> Đổi mục tiêu
      </Link>
    )
  return null
}
