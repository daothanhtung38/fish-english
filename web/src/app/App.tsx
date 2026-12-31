import { Account } from '../features/pilot/Account'
import { Journey, Menu } from '../features/pilot/Path'
import { Contact, Feedback, Policy, PilotAdmin } from '../features/pilot/Feedback'
import { Connectivity } from '../features/pilot/Connectivity'
import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, Link } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from '../features/auth'
import { GoalsPage } from '../features/Goals'
import { Dashboard } from '../features/Dashboard'
import { SettingsPage } from '../features/Settings'
import { Landing } from '../features/Landing'
import { AppShell } from '../shared/AppShell'
import { Library } from '../features/catalog/Library'
import { SampleLessonPage } from '../features/catalog/sampleLessons'
import { LessonDetail } from '../features/catalog/LessonDetail'
import { pageList, routeFor, screens } from '../features/professional/screens'
import { SampleProvider } from '../features/professional/Session'
import { Professional, DialogOutlet } from '../features/professional/Professional'

const AuthPage = lazy(() => import('../features/AuthPages').then((module) => ({ default: module.AuthPage })))
const Vocabulary = lazy(() => import('../features/vocabulary/Vocabulary'))
const ProgressPage = lazy(() => import('../features/study/ProgressPage'))
const StudyRoom = lazy(() => import('../features/study/StudyRoom'))
function screenRoutes(kind: string) {
  return pageList
    .filter(
      ([id, s]) =>
        s.kind === kind &&
        ![
          'path',
          'menu',
          'feedback',
          'contact',
          'policy',
          'terms',
          'otp',
          'topic',
          'listenActive',
          'check',
          'result',
          'speak',
          'progress',
          'history',
          'vocab',
          'deck',
          'notebook',
          'decks',
          'dict',
          'review',
          'flash',
          'back',
        ].includes(id),
    )
    .map(([id, s]) => <Route key={id} path={s.path} element={<Professional id={id} />} />)
}
function Workspace() {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  const panel = new URLSearchParams(search).get('dialog')
  useEffect(() => {
    document.title =
      (pathname.startsWith('/lessons/shadowing/')
        ? 'Luyện nhại'
        : pathname === '/notes'
          ? 'Ghi chú cá nhân'
          : pathname.startsWith('/lessons/dictation/')
            ? 'Phòng nghe chép'
            : screens[routeFor(pathname) || '']?.title ||
              (pathname.startsWith('/vocabulary/') ? 'Bộ thẻ' : 'Học tiếng Anh')) + ' · Fish English'
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <SampleProvider
      key={
        ['/forgot-password', '/reset-password', '/contact-us'].includes(pathname)
          ? 'public-form'
          : user?.id || 'guest'
      }
    >
      <Connectivity />
      <Suspense
        fallback={
          <p className="loading-screen" role="status">
            Đang mở trang…
          </p>
        }
      >
        <Outlet />
      </Suspense>
      {panel &&
        panel !== 'newWord' &&
        panel !== 'reviewForm' &&
        !pathname.startsWith('/lessons/dictation/') &&
        user?.preferences.onboardingCompleted && (
          <Suspense fallback={null}>
            <DialogOutlet />
          </Suspense>
        )}
    </SampleProvider>
  )
}
const EditorLibrary = lazy(() =>
  import('../features/catalog/EditorLibrary').then((module) => ({ default: module.EditorLibrary })),
)
const RevisionEditor = lazy(() =>
  import('../features/catalog/RevisionEditor').then((module) => ({ default: module.RevisionEditor })),
)
const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: true } } })
function Protected({ onboarding = false }: { onboarding?: boolean }) {
  const auth = useAuth(),
    location = useLocation()
  if (auth.loading)
    return (
      <div className="loading-screen" role="status">
        <span className="spinner" />
        Đang mở góc học tập…
      </div>
    )
  if (auth.error)
    return (
      <main className="state-page">
        <h1>Chưa kết nối được với Fish English</h1>
        <p>{auth.error.message}</p>
        <button className="btn primary" onClick={auth.retry}>
          Thử lại
        </button>
      </main>
    )
  if (!auth.user)
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (!onboarding && !auth.user.preferences.onboardingCompleted) return <Navigate to="/onboarding" replace />
  return <Outlet />
}
function NotFound() {
  return (
    <main className="state-page">
      <span className="eyebrow">404</span>
      <h1>Trang này chưa có trong hành trình.</h1>
      <p>Mình cùng quay lại góc học tập nhé.</p>
      <Link className="btn primary" to="/dashboard">
        Về trang chủ
      </Link>
    </main>
  )
}
function AdminOnly() {
  return useAuth().user?.roles.includes('ADMIN') ? <PilotAdmin /> : <Navigate to="/403" replace />
}
function RequireEditor() {
  const { user } = useAuth()
  return user?.roles.some((role) => role === 'EDITOR' || role === 'ADMIN') ? (
    <Outlet />
  ) : (
    <Navigate to="/403" replace />
  )
}
export function App() {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Workspace />}>
              {screenRoutes('public')}
              <Route path="/privacy-policy" element={<Policy />} />
              <Route path="/terms-of-service" element={<Policy terms />} />
              <Route path="/contact-us" element={<Contact />} />
              <Route path="/forgot-password" element={<Account key="forgot" />} />
              <Route path="/reset-password" element={<Account key="reset" />} />
              <Route path="/auth/login" element={<Navigate replace to="/login" />} />
              <Route path="/auth/register" element={<Navigate replace to="/register" />} />
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<AuthPage key="login" mode="login" />} />
              <Route path="/register" element={<AuthPage key="register" mode="register" />} />
              <Route element={<Protected onboarding />}>
                <Route path="/auth/otp" element={<Account key="verify" />} />
                <Route path="/onboarding" element={<GoalsPage />} />
              </Route>
              <Route element={<Protected />}>
                {screenRoutes('exam')}
                <Route element={<AppShell />}>
                  {screenRoutes('study')}
                  <Route path="/learning-path" element={<Journey />} />
                  <Route path="/menu" element={<Menu />} />
                  <Route path="/feedbacks" element={<Feedback />} />
                  <Route path="/admin/pilot" element={<AdminOnly />} />
                  <Route path="/vocabulary" element={<Vocabulary />} />
                  <Route path="/vocabulary/community" element={<Vocabulary />} />
                  <Route path="/vocabulary/:slug" element={<Vocabulary />} />
                  <Route path="/my-vocabulary" element={<Vocabulary />} />
                  <Route path="/dictionary" element={<Vocabulary />} />
                  <Route path="/review" element={<Vocabulary />} />
                  <Route path="/review/cards/*" element={<Vocabulary />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/profile" element={<SettingsPage key="profile" profile />} />
                  <Route path="/settings" element={<SettingsPage key="settings" />} />
                  <Route path="/topics" element={<Library />} />
                  <Route path="/topics/:topic" element={<Library />} />
                  <Route path="/dictation" element={<Library mode="dictation" />} />
                  <Route path="/lessons/dictation/:slug" element={<StudyRoom />} />
                  <Route path="/lessons/dictation/:slug/check" element={<StudyRoom />} />
                  <Route path="/lessons/coffee/result" element={<StudyRoom />} />
                  <Route path="/lessons/shadowing/:slug" element={<StudyRoom />} />
                  <Route path="/progress" element={<ProgressPage />} />
                  <Route path="/history" element={<ProgressPage />} />
                  <Route path="/notes" element={<ProgressPage />} />
                  <Route path="/shadowing" element={<Library mode="shadowing" />} />
                  <Route path="/practice/:slug" element={<SampleLessonPage />} />
                  <Route path="/lessons/:slug" element={<LessonDetail />} />
                  <Route element={<RequireEditor />}>
                    <Route path="/editor/lessons" element={<EditorLibrary />} />
                    <Route path="/editor/lessons/new" element={<RevisionEditor />} />
                    <Route path="/editor/revisions/:id" element={<RevisionEditor />} />
                  </Route>
                </Route>
              </Route>
              <Route
                path="/403"
                element={
                  <main className="state-page">
                    <h1>Bạn chưa có quyền truy cập</h1>
                    <Link to="/dashboard">Về trang chủ</Link>
                  </main>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
