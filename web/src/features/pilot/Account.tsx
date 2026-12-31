import { useState, useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2, Mail, LockKeyhole } from 'lucide-react'
import { Brand } from '../../shared/Brand'
import { useAuth } from '../auth'
import { clearCsrf } from '../../api/client'
import { send } from './client'
import './pilot.css'

export function PublicLayout({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  const { user } = useAuth()
  return (
    <div className="pilot pf-public">
      <header>
        <Brand to={user ? '/dashboard' : '/'} />
        <Link className="pf-link" to={user ? '/dashboard' : '/login'}>
          <ArrowLeft size={16} />
          {user ? 'Trang chủ' : 'Đăng nhập'}
        </Link>
      </header>
      <main className={narrow ? 'pf-narrow' : ''}>{children}</main>
      <footer>
        <Link to="/privacy-policy">Quyền riêng tư</Link>
        <Link to="/terms-of-service">Điều khoản sử dụng</Link>
        <Link to="/contact-us">Liên hệ</Link>
      </footer>
    </div>
  )
}
export function Account() {
  const { pathname, hash } = useLocation()
  const { user } = useAuth()
  const cache = useQueryClient()
  const verify = pathname === '/auth/otp',
    reset = pathname === '/reset-password'
  const [value, setValue] = useState('')
  const [error, report] = useState(''),
    [status, notify] = useState('')
  const [done, finish] = useState(false),
    [busy, work] = useState(false),
    [wait, delay] = useState(0)
  useEffect(() => {
    if (!wait) return
    const timer = setTimeout(() => delay(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])
  const title = verify ? 'Kiểm tra email' : reset ? 'Đặt lại mật khẩu' : 'Quên mật khẩu?'
  async function submit(resend = false) {
    work(true)
    report('')
    notify('')
    try {
      if (resend) {
        await send('/auth/resend')
        delay(45)
        notify('Đã yêu cầu mã mới. Hãy kiểm tra hộp thư.')
        return
      }
      if (verify) {
        await send('/auth/verify', { code: value })
        await cache.invalidateQueries({ queryKey: ['me'] })
      } else if (reset) {
        await send('/auth/reset-password', { password: value, token: hash.slice(1) })
        window.history.replaceState(window.history.state, '', pathname)
        clearCsrf()
        window.dispatchEvent(new Event('luma:unauthorized'))
      } else await send('/auth/forgot-password', { email: value.trim() })
      setValue('')
      finish(true)
    } catch (e) {
      report((e as Error).message)
    } finally {
      work(false)
    }
  }
  const success = done || (verify && user?.emailVerified)
  return (
    <PublicLayout narrow>
      <section className="pf-box pf-account">
        <div className="pf-symbol">{success ? <CheckCircle2 /> : reset ? <LockKeyhole /> : <Mail />}</div>
        {success ? (
          <>
            <h1>{verify ? 'Email đã xác minh' : reset ? 'Đã đổi mật khẩu' : 'Kiểm tra hộp thư'}</h1>
            <p role="status">
              {verify
                ? 'Bạn có thể tiếp tục học và khôi phục tài khoản qua email.'
                : reset
                  ? 'Các phiên cũ đã được thu hồi. Hãy đăng nhập bằng mật khẩu mới.'
                  : 'Nếu địa chỉ này có tài khoản, bạn sẽ nhận được liên kết đặt lại mật khẩu trong email. Liên kết có hiệu lực 20 phút.'}
            </p>
            <Link className="btn primary" to={verify ? '/learning-path' : '/login'}>
              {verify ? 'Tiếp tục học' : 'Đăng nhập'}
            </Link>
          </>
        ) : (
          <>
            <h1>{title}</h1>
            {reset && !/^[a-zA-Z0-9_-]{43}$/.test(hash.slice(1)) ? (
              <p role="alert">
                Liên kết chưa đầy đủ. <Link to="/forgot-password">Lấy liên kết mới</Link>
              </p>
            ) : (
              <>
                <p>
                  {verify
                    ? 'Nhập mã sáu chữ số đã gửi tới ' + user?.email + '. Mã có hiệu lực 10 phút.'
                    : reset
                      ? 'Chọn mật khẩu từ 10 đến 72 ký tự. Sau khi đổi, bạn cần đăng nhập lại trên tất cả thiết bị.'
                      : 'Nhập email đăng ký để nhận liên kết đặt lại mật khẩu.'}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void submit()
                  }}
                >
                  <label>
                    {verify ? 'Mã xác minh' : reset ? 'Mật khẩu mới' : 'Email đăng ký'}
                    <input
                      className={verify ? 'pf-code' : ''}
                      autoComplete={verify ? 'one-time-code' : reset ? 'new-password' : 'email'}
                      type={verify ? 'text' : reset ? 'password' : 'email'}
                      value={value}
                      inputMode={verify ? 'numeric' : undefined}
                      onChange={(e) =>
                        setValue(verify ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value)
                      }
                      aria-invalid={!!error}
                      required
                      minLength={verify ? 6 : reset ? 10 : 1}
                      maxLength={verify ? 6 : reset ? 72 : 254}
                    />
                  </label>
                  {error && <p role="alert">{error}</p>}
                  {status && <p role="status">{status}</p>}
                  <button className="btn primary" disabled={busy}>
                    {busy
                      ? 'Đang xử lý…'
                      : verify
                        ? 'Xác nhận mã'
                        : reset
                          ? 'Lưu mật khẩu mới'
                          : 'Gửi liên kết'}
                  </button>
                </form>
                {verify && (
                  <button className="pf-link" disabled={busy || wait > 0} onClick={() => void submit(true)}>
                    {wait ? 'Gửi lại sau ' + wait + ' giây' : 'Gửi lại mã'}
                  </button>
                )}
                {reset && (
                  <Link className="pf-link" to="/forgot-password">
                    Yêu cầu liên kết khác
                  </Link>
                )}
              </>
            )}
          </>
        )}
      </section>
    </PublicLayout>
  )
}
export function AccountControls() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false),
    [error, report] = useState('')
  async function revoke() {
    if (!window.confirm('Đăng xuất tài khoản này trên tất cả thiết bị, bao gồm thiết bị hiện tại?')) return
    setBusy(true)
    try {
      await send('/me/revoke-sessions')
      clearCsrf()
      window.dispatchEvent(new Event('luma:unauthorized'))
    } catch (e) {
      report((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="pilot pf-security">
      <h2>Bảo mật tài khoản</h2>
      {user!.emailVerified ? (
        <p>Đã xác minh email</p>
      ) : (
        <Link className="pf-link" to="/auth/otp">
          Xác minh email
        </Link>
      )}
      <Link className="pf-link" to="/forgot-password">
        Đặt lại mật khẩu
      </Link>
      <button className="pf-link" type="button" disabled={busy} onClick={() => void revoke()}>
        Đăng xuất tất cả thiết bị
      </button>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
