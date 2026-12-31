import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MessageSquarePlus, Star } from 'lucide-react'
import { Dialog } from '../vocabulary/DictionaryPopover'
import { useAuth } from '../auth'
import { api } from '../../api/client'
import { PublicLayout } from './Account'
import { type Schema, send } from './client'
import './pilot.css'

const labels = {
  BUG: 'Báo lỗi',
  LESSON: 'Học liệu và bài tập',
  ACCOUNT: 'Tài khoản',
  PRIVACY: 'Quyền riêng tư',
  OTHER: 'Hỗ trợ khác',
}
type Category = Schema['SupportForm']['category']

export function Contact() {
  const { user } = useAuth()
  const [email, setEmail] = useState<string>(),
    [category, select] = useState<Category>('BUG'),
    [body, edit] = useState('')
  const [error, report] = useState(''),
    [ticket, setTicket] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <PublicLayout>
      <div className="pf-page">
        <div>
          <h1>Bạn cần hỗ trợ điều gì?</h1>
          <p>Gửi câu hỏi hoặc báo lỗi cho nhóm Fish English.</p>
        </div>
        <div className="pf-columns">
          <section className="pf-box">
            {ticket ? (
              <div role="status">
                <h2>Đã nhận yêu cầu</h2>
                <p>
                  Mã yêu cầu của bạn là <b>{ticket}</b>. Hãy lưu mã này để tiện đối chiếu.
                </p>
                <Link className="pf-link" to={user ? '/dashboard' : '/login'}>
                  Quay lại học
                </Link>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  setBusy(true)
                  report('')
                  try {
                    const result = await send<Schema['PilotReceipt']>('/contact', {
                      email: email ?? user?.email,
                      category,
                      body,
                    })
                    setTicket(result.id.slice(0, 8))
                  } catch (e) {
                    report((e as Error).message)
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                <label>
                  Email liên hệ
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email ?? user?.email ?? ''}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <label>
                  Chủ đề
                  <select value={category} onChange={(e) => select(e.target.value as Category)}>
                    {Object.entries(labels).map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Mô tả chi tiết
                  <textarea
                    rows={5}
                    required
                    value={body}
                    onChange={(e) => edit(e.target.value)}
                    maxLength={2000}
                    placeholder="Bạn gặp vấn đề ở bước nào?"
                  />
                </label>
                <p>Chỉ nhóm quản trị xem được yêu cầu này. Vui lòng không gửi mật khẩu hay mã xác minh.</p>
                {error && <p role="alert">{error}</p>}
                <button className="btn primary" disabled={!body.trim() || busy}>
                  {busy ? 'Đang gửi…' : 'Gửi yêu cầu'}
                </button>
              </form>
            )}
          </section>
          <aside className="pf-box">
            <h2>Câu hỏi thường gặp</h2>
            <details>
              <summary>Làm sao để bật micro?</summary>
              <p>Cho phép micro trong cài đặt trang của trình duyệt. Trở lại Shadowing và chọn Ghi âm.</p>
            </details>
            <details>
              <summary>Đổi mục tiêu ở đâu?</summary>
              <p>
                Mở <Link to="/settings">Cài đặt</Link>, chọn mục tiêu và trình độ rồi lưu.
              </p>
            </details>
            <details>
              <summary>Yêu cầu xóa dữ liệu thế nào?</summary>
              <p>
                Chọn chủ đề Quyền riêng tư và nhập địa chỉ bạn đã đăng ký. Nhóm quản trị cần xác nhận quyền sở
                hữu trước khi xử lý.
              </p>
            </details>
          </aside>
        </div>
      </div>
    </PublicLayout>
  )
}
function ReviewDialog({ close }: { close: (sent: boolean) => void }) {
  const [stars, rate] = useState(0),
    [body, edit] = useState(''),
    [shared, share] = useState(false)
  const [busy, work] = useState(false),
    [error, report] = useState('')
  return (
    <Dialog title="Viết đánh giá" close={() => close(false)}>
      <form
        className="pilot pf-review"
        onSubmit={async (e) => {
          e.preventDefault()
          work(true)
          report('')
          try {
            await send('/feedback', { stars, body, shared } satisfies Schema['ReviewForm'])
            close(true)
          } catch (e) {
            report((e as Error).message)
          } finally {
            work(false)
          }
        }}
      >
        <fieldset>
          <legend>Trải nghiệm của bạn thế nào?</legend>
          <div className="pf-stars">
            {[1, 2, 3, 4, 5].map((v) => (
              <label key={v}>
                <input
                  type="radio"
                  name="stars"
                  checked={stars === v}
                  aria-label={v + ' sao'}
                  value={v}
                  onChange={() => rate(v)}
                  required
                />
                <Star size={25} fill={v <= stars ? 'currentColor' : 'none'} />
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          Điều bạn muốn cải thiện
          <textarea
            rows={4}
            required
            maxLength={1000}
            value={body}
            placeholder="Mình muốn Fish English…"
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <label className="pf-consent">
          <input type="checkbox" checked={shared} onChange={(e) => share(e.target.checked)} />
          Chia sẻ ẩn danh với người học khác
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn primary" disabled={busy || !stars || !body.trim()}>
          {busy ? 'Đang gửi…' : 'Gửi đánh giá'}
        </button>
      </form>
    </Dialog>
  )
}
export function Feedback() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [sent, thank] = useState(false)
  const q = useQuery({
    queryKey: ['feedback', user!.id],
    queryFn: () => api<Schema['FeedbackBoard']>('/feedback'),
  })
  return (
    <div className="pilot pf-page">
      <div className="pf-row">
        <div>
          <h1>Góp ý từ người học</h1>
          <p>Chia sẻ trải nghiệm học tiếng Anh của bạn.</p>
        </div>
        <button
          className="btn primary"
          onClick={() => {
            thank(false)
            setParams({ dialog: 'reviewForm' })
          }}
        >
          <MessageSquarePlus size={17} />
          Viết đánh giá
        </button>
      </div>
      {sent && <p role="status">Cảm ơn bạn đã gửi đánh giá.</p>}
      <div className="pf-columns">
        <section className="pf-box">
          <h2>Gần đây</h2>
          {q.isPending ? (
            <p>Đang tải đánh giá…</p>
          ) : q.isError ? (
            <p role="alert">
              {q.error.message} <button onClick={() => void q.refetch()}>Thử lại</button>
            </p>
          ) : q.data.items.length ? (
            q.data.items.map((m) => (
              <article key={m.id}>
                <div className="pf-row">
                  <b>{m.mine ? 'Bạn' : 'Người học ẩn danh'}</b>
                  <strong>
                    <Star size={14} /> {m.stars} / 5
                  </strong>
                </div>
                <small>
                  {new Date(m.createdAt).toLocaleDateString('vi-VN')} · {m.shared ? 'Đã chia sẻ' : 'Riêng tư'}
                </small>
                <p>{m.body}</p>
              </article>
            ))
          ) : (
            <p>Chưa có đánh giá nào. Bạn có thể gửi góp ý riêng cho nhóm.</p>
          )}
        </section>
        <aside className="pf-box">
          <h2>Điểm trung bình</h2>
          <b className="pf-score">
            {q.data?.count
              ? q.data.average.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' / 5'
              : '—'}
          </b>
          <p>{q.data?.count ?? 0} đánh giá đã chia sẻ</p>
          <Link className="pf-link" to="/contact-us">
            Báo lỗi hoặc cần hỗ trợ
          </Link>
        </aside>
      </div>
      {params.get('dialog') === 'reviewForm' && (
        <ReviewDialog
          close={(ok) => {
            setParams({}, { replace: true })
            if (ok) {
              thank(true)
              void q.refetch()
            }
          }}
        />
      )}
    </div>
  )
}
const names: Record<string, string> = {
  REGISTERED: 'Đăng ký',
  ONBOARDED: 'Chọn mục tiêu',
  STARTED: 'Mở bài',
  PRACTICED: 'Luyện ít nhất một câu',
  COMPLETED: 'Hoàn thành bài',
}
export function PilotAdmin() {
  const q = useQuery({
    queryKey: ['admin', 'pilot'],
    queryFn: () => api<Schema['PilotReport']>('/admin/pilot'),
    refetchInterval: 60000,
  })
  if (q.isPending) return <p>Đang tải thống kê…</p>
  if (q.isError) return <p role="alert">{q.error.message}</p>
  const { funnel, messages, serverErrors } = q.data
  return (
    <div className="pilot pf-page">
      <h1>Theo dõi bản thử</h1>
      <section className="pf-box">
        <h2>Từ đăng ký đến hoàn thành bài</h2>
        <p>Số người học đã tới từng bước và số người chưa sang bước kế tiếp, tính từ khi tạo tài khoản.</p>
        {funnel.stages.map((s, i) => (
          <article key={s.key}>
            <div className="pf-row">
              <b>{names[s.key]}</b>
              <span>
                {s.reached} người {i < 4 && '· ' + s.left + ' chưa tiếp tục'}
              </span>
            </div>
            <progress aria-label={names[s.key]} value={s.reached} max={funnel.stages[0].reached || 1} />
          </article>
        ))}
        <p>
          Đã ghi âm {funnel.recorded} · Đã lưu từ {funnel.saved} · Đã ôn {funnel.reviewed}
        </p>
        <p>Lỗi API từ lần khởi động gần nhất · {serverErrors}</p>
      </section>
      <section className="pf-box">
        <h2>100 phản hồi gần nhất</h2>
        {messages.map((m) => (
          <article key={m.id}>
            <b>
              {labels[m.category as Category] ?? 'Đánh giá ' + m.stars + '/5'} · {m.id.slice(0, 8)}
            </b>
            <p>{m.body}</p>
            <small>
              {new Date(m.createdAt).toLocaleString('vi-VN')} ·{' '}
              {m.contactEmail || (m.shared ? 'Đã chia sẻ' : 'Riêng tư')}
            </small>
          </article>
        ))}
      </section>
    </div>
  )
}
export function Policy({ terms = false }: { terms?: boolean }) {
  const points = terms
    ? [
        [
          'Phạm vi bản học thử',
          'Bạn có thể luyện nghe, thu âm trên thiết bị, lưu từ và ôn tập. Nội dung và tính năng có thể thay đổi theo phản hồi. Điểm luyện tập dùng để theo dõi tiến bộ cá nhân.',
        ],
        [
          'Tài khoản của bạn',
          'Hãy dùng email bạn kiểm soát. Giữ kín mật khẩu, mã xác minh và liên kết đặt lại mật khẩu. Bạn có thể đăng xuất mọi thiết bị trong Cài đặt.',
        ],
        [
          'Học liệu và nội dung chia sẻ',
          'Chỉ đăng nội dung bạn được phép chia sẻ. Tránh đưa thông tin cá nhân, nội dung xúc phạm hoặc bài làm của người khác vào nhận xét công khai.',
        ],
        [
          'Hỗ trợ trong thời gian thử nghiệm',
          'Báo lỗi qua trang Liên hệ. Ghi rõ màn hình gặp lỗi và các bước đã thực hiện. Không gửi thông tin đăng nhập.',
        ],
      ]
    : [
        [
          'Thông tin tài khoản',
          'Fish English lưu tên hiển thị, email, mật khẩu đã mã hóa một chiều, mục tiêu, trình độ và múi giờ. Cookie phiên giúp bạn duy trì đăng nhập.',
        ],
        [
          'Dữ liệu học tập',
          'Hệ thống lưu câu trả lời, gợi ý, điểm, lịch sử luyện tập, từ đã lưu, ghi chú và lịch ôn để bạn tiếp tục học. Một số tùy chọn giao diện được lưu trên thiết bị.',
        ],
        [
          'Micro và thống kê',
          'Khi bạn cho phép, Shadowing giữ bản thu trong bộ nhớ của tab và xóa khi rời phòng. Máy chủ ghi nhận bạn đã thu thành công. Báo cáo tổng hợp chỉ đếm số người ở từng bước, không gửi nội dung bài làm hoặc bản thu vào thống kê.',
        ],
        [
          'Phản hồi và hỗ trợ',
          'Nhóm quản trị đọc yêu cầu hỗ trợ, email liên hệ và góp ý. Chỉ khi bạn bật chia sẻ thì người học khác mới đọc được nội dung đánh giá và số sao, không kèm tên hay email.',
        ],
        [
          'Quản lý dữ liệu',
          'Dữ liệu gắn với tài khoản được giữ để bạn quay lại học và có thể tồn tại trong bản sao lưu. Để hỏi về dữ liệu, yêu cầu xuất hoặc xóa tài khoản, chọn Quyền riêng tư trên trang Liên hệ.',
        ],
      ]
  return (
    <PublicLayout>
      <section className="pf-page pf-reading">
        <h1>{terms ? 'Điều khoản sử dụng' : 'Quyền riêng tư'}</h1>
        <div className="pf-box">
          {points.map(([heading, text]) => (
            <article key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </article>
          ))}
          <Link className="pf-link" to="/contact-us">
            Liên hệ nhóm Fish English
          </Link>
        </div>
      </section>
    </PublicLayout>
  )
}
