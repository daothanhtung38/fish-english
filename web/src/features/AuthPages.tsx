import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, Eye, EyeOff, CirclePlay } from 'lucide-react'
import { useAuth } from './auth'
import { SoundBars } from './professional/PublicShell'
import { Brand } from '../shared/Brand'
import { ApiError } from '../api/client'

const schema = z.object({
  displayName: z.string().trim().max(80, 'Tên tối đa 80 ký tự.'),
  email: z
    .email('Địa chỉ email chưa hợp lệ.')
    .max(254)
    .transform((s) => s.trim().toLowerCase()),
  password: z.string().min(10, 'Mật khẩu cần ít nhất 10 ký tự.').max(72, 'Mật khẩu tối đa 72 ký tự.'),
})
type Values = z.infer<typeof schema>
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register'
  const auth = useAuth(),
    navigate = useNavigate(),
    location = useLocation()
  const [show, setShow] = useState(false),
    [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    setValue,
    setError: fieldError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: '', email: '', password: '' },
  })
  const rawFrom = (location.state as { from?: string } | null)?.from
  const from =
    rawFrom?.startsWith('/') && !rawFrom.startsWith('//') && !['/login', '/register'].includes(rawFrom)
      ? rawFrom
      : '/dashboard'
  if (auth.user)
    return <Navigate to={auth.user.preferences.onboardingCompleted ? from : '/onboarding'} replace />
  async function submit(data: Values) {
    setError('')
    if (registering && !data.displayName) {
      fieldError('displayName', { message: 'Cho Fish English biết tên của bạn nhé.' })
      return
    }
    try {
      const me = registering ? await auth.register(data) : await auth.login(data.email, data.password)
      navigate(me.preferences.onboardingCompleted ? from : '/onboarding', { replace: true })
    } catch (e) {
      if (e instanceof ApiError)
        Object.entries(e.fields).forEach(([k, v]) => {
          if (['email', 'password', 'displayName'].includes(k)) fieldError(k as keyof Values, { message: v })
        })
      setError(e instanceof Error ? e.message : 'Vui lòng thử lại.')
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-form-pane">
        <Brand />
        <Link to="/" className="back-link">
          <ArrowLeft size={16} />
          Về trang chủ
        </Link>
        <div className="auth-form-wrap">
          <span className="eyebrow">MỖI NGÀY MỘT CHÚT TIẾN BỘ</span>
          <h1>{registering ? 'Bắt đầu cùng Fish English.' : 'Chào mừng bạn trở lại.'}</h1>
          <p className="muted">
            {registering
              ? 'Một tài khoản. Một hành trình tiếng Anh của riêng bạn.'
              : 'Lưu bài đang học và đồng bộ trên mọi thiết bị.'}
          </p>
          <form onSubmit={handleSubmit(submit)} noValidate>
            {registering && (
              <label>
                Tên của bạn
                <input
                  autoComplete="name"
                  placeholder="Bạn muốn Fish English gọi bạn là gì?"
                  {...register('displayName')}
                  aria-invalid={!!errors.displayName}
                />
                {errors.displayName && <small className="field-error">{errors.displayName.message}</small>}
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                placeholder="ban@email.com"
                {...register('email')}
                aria-invalid={!!errors.email}
              />
              {errors.email && <small className="field-error">{errors.email.message}</small>}
            </label>
            <label>
              Mật khẩu
              <div className="password-field">
                <input
                  type={show ? 'text' : 'password'}
                  autoComplete={registering ? 'new-password' : 'current-password'}
                  placeholder="Ít nhất 10 ký tự"
                  {...register('password')}
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <small className="field-error">{errors.password.message}</small>}
            </label>
            {error && (
              <div className="error-box" role="alert">
                {error}
              </div>
            )}
            <button className="btn primary full" disabled={isSubmitting}>
              {isSubmitting ? 'Đang kết nối…' : registering ? 'Tạo tài khoản' : 'Đăng nhập'}
              <ArrowRight size={17} />
            </button>
          </form>
          {!registering && (
            <p className="auth-switch">
              <Link to="/forgot-password">Quên mật khẩu?</Link>
            </p>
          )}
          <p className="auth-switch">
            {registering ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
            <Link to={registering ? '/login' : '/register'} state={{ from }}>
              {registering ? 'Đăng nhập' : 'Đăng ký miễn phí'}
            </Link>
          </p>
          {!registering && import.meta.env.DEV && (
            <button
              className="demo-fill"
              onClick={() => {
                setValue('email', 'demo@luma.local')
                setValue('password', 'LumaDemo!2026')
              }}
            >
              Điền tài khoản trải nghiệm cục bộ <ArrowRight size={14} />
            </button>
          )}
        </div>
        <div className="auth-legal">
          <Link to="/terms-of-service">Điều khoản sử dụng</Link>　·　
          <Link to="/privacy-policy">Quyền riêng tư</Link>
        </div>
        <p className="auth-copyright">© {new Date().getFullYear()} Fish English · Học theo nhịp của bạn.</p>
      </section>
      <aside
        className="auth-visual"
        style={{ backgroundImage: 'linear-gradient(180deg,#061d2030,#10202de0),url(/assets/london.jpg)' }}
      >
        <Link className="login-sample" to="/lessons/a-weekend-in-london">
          <span>B1　/　 A WEEKEND IN LONDON</span>
          <h2>“Let’s take the scenic route.”</h2>
          <p>Mình đi đường có cảnh đẹp nhé.</p>
          <div>
            <CirclePlay size={40} />
            <SoundBars count={58} />
            <span>00:06</span>
          </div>
        </Link>
      </aside>
    </main>
  )
}
