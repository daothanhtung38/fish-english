import { FrogMascot } from '../shared/FrogMascot'
import { useState } from 'react'
import { useNavigate, Navigate, Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  MessageCircle,
  BriefcaseBusiness,
  Plane,
  GraduationCap,
  Target,
} from 'lucide-react'
import { useAuth } from './auth'
import { Brand } from '../shared/Brand'
export const goals = [
  {
    id: 'COMMUNICATION',
    title: 'Giao tiếp mỗi ngày',
    text: 'Tự tin trong những cuộc trò chuyện.',
    icon: MessageCircle,
  },
  {
    id: 'WORK',
    title: 'Tiếng Anh công việc',
    text: 'Mở thêm cơ hội trong công việc.',
    icon: BriefcaseBusiness,
  },
  { id: 'TRAVEL', title: 'Khám phá thế giới', text: 'Kết nối trên những hành trình mới.', icon: Plane },
  { id: 'IELTS', title: 'Luyện thi IELTS', text: 'Từng bước đến mục tiêu của bạn.', icon: GraduationCap },
  { id: 'TOEIC', title: 'Luyện thi TOEIC', text: 'Xây nền tảng cho kỳ thi sắp tới.', icon: Target },
] as const
export function GoalsPage() {
  const { user, update } = useAuth(),
    nav = useNavigate()
  const [step, setStep] = useState(0),
    [goal, setGoal] = useState(user?.preferences.goal || 'COMMUNICATION')
  const [cefr, setCefr] = useState(user?.preferences.cefr || 'A2'),
    [minutes, setMinutes] = useState(user?.preferences.dailyMinutes || 20)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  if (!user) return <Navigate to="/login" replace />
  async function save() {
    if (!user) return
    setBusy(true)
    setError('')
    try {
      await update({
        version: user.preferences.version,
        goal,
        cefr,
        dailyMinutes: minutes,
        onboardingCompleted: true,
      })
      nav('/dashboard', { replace: true })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="onboarding">
      <header>
        <Brand />
        {user.preferences.onboardingCompleted && <Link to="/dashboard">Về trang chủ</Link>}
        <span>BƯỚC {step + 1} / 2</span>
      </header>
      <div className="onboard-progress">
        <i style={{ width: step ? '100%' : '50%' }} />
      </div>
      <section className="mascot-onboarding">
        <FrogMascot className="onboard-mascot" pose={step === 0 ? 'shocked' : 'graduate'} />
        <span className="eyebrow">MỘT HÀNH TRÌNH CỦA RIÊNG BẠN</span>
        <h1>{step === 0 ? 'Bạn học tiếng Anh để làm gì?' : 'Chọn nhịp học phù hợp với bạn.'}</h1>
        <p className="muted">Bạn có thể thay đổi các lựa chọn này bất cứ lúc nào trong Cài đặt.</p>
        {step === 0 ? (
          <div className="goal-options">
            {goals.map(({ id, title, text, icon: Icon }) => (
              <button
                key={id}
                className={`goal-option ${goal === id ? 'selected' : ''}`}
                aria-pressed={goal === id}
                onClick={() => setGoal(id)}
              >
                <span className="goal-symbol">
                  <Icon size={23} />
                </span>
                <span>
                  <b>{title}</b>
                  <small>{text}</small>
                </span>
                <span className="check-circle">{goal === id && <Check size={14} />}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <h3>Trình độ hiện tại</h3>
            <div className="level-options">
              {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l, i) => (
                <button
                  aria-pressed={cefr === l}
                  className={cefr === l ? 'selected' : ''}
                  key={l}
                  onClick={() => setCefr(l as typeof cefr)}
                >
                  <b>{l}</b>
                  <small>{['Mới bắt đầu', 'Sơ cấp', 'Trung cấp', 'Khá', 'Nâng cao', 'Thành thạo'][i]}</small>
                </button>
              ))}
            </div>
            <h3>Mỗi ngày bạn dành được bao lâu?</h3>
            <div className="minute-options">
              {[10, 15, 20, 30].map((m) => (
                <button
                  className={minutes === m ? 'selected' : ''}
                  aria-pressed={minutes === m}
                  key={m}
                  onClick={() => setMinutes(m as typeof minutes)}
                >
                  {m} phút{m === 20 && <small>Gợi ý từ Fish English</small>}
                </button>
              ))}
            </div>
            <div className="tip-box">
              Bắt đầu từ một mục tiêu vừa sức. Điều quan trọng là bạn quay lại ngày mai.
            </div>
          </>
        )}
        {error && (
          <p className="error-box" role="alert">
            {error}
          </p>
        )}
        <div className="onboard-actions">
          {step > 0 && (
            <button className="btn secondary" onClick={() => setStep(0)} disabled={busy}>
              Quay lại
            </button>
          )}
          <button
            className="btn primary"
            onClick={() => (step === 0 ? setStep(1) : void save())}
            disabled={busy}
          >
            {busy ? 'Đang lưu…' : step === 0 ? 'Tiếp tục' : 'Bắt đầu hành trình'}
            <ArrowRight size={17} />
          </button>
        </div>
      </section>
    </main>
  )
}
