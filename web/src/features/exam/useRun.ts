import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../../api/client'
import { useAuth } from '../auth'
import { resultUrl, type Run, type Answer, type Result } from './data'

type Pending = Record<string, Answer>
type Action = 'pause' | 'resume' | 'submit'
export function useRun(id: string) {
  const base = '/exam-runs/' + id
  const user = useAuth().user!
  const cache = 'exam:' + user.id + ':' + id
  const nav = useNavigate()
  const pending = useRef<Pending>({})
  const [run, setRun] = useState<Run>()
  const [remaining, setRemaining] = useState(0)
  const [status, setStatus] = useState('Đang kết nối')
  const [issue, setIssue] = useState('')
  const [busy, setBusy] = useState(false)
  const [position, setPosition] = useState(0)
  const clock = useRef({ ms: 0, at: 0 })
  const running = useRef(false)
  const saving = useRef(false)
  const sequence = useRef(0)
  const blocked = useRef(false)
  const alive = useRef(false)
  const loading = useRef<number | null>(null)
  const actionKey = useRef({ name: '', key: '' })
  const sync = useRef<() => void>(() => {})
  const updateCache = () => {
    try {
      if (Object.keys(pending.current).length) sessionStorage.setItem(cache, JSON.stringify(pending.current))
      else sessionStorage.removeItem(cache)
    } catch {
      /* The in-memory queue also works when storage is unavailable. */
    }
  }
  function done() {
    running.current = false
    pending.current = {}
    updateCache()
    sessionStorage.removeItem(cache + ':index')
    nav(resultUrl(id), { replace: true })
  }
  function accept(data: Run) {
    if (data.status === 'SUBMITTED') {
      done()
      return
    }
    running.current = data.status === 'ACTIVE'
    const ms = data.deadline
      ? Math.max(0, Date.parse(data.deadline) - Date.parse(data.serverTime))
      : data.remainingMs
    clock.current = { ms, at: performance.now() }
    setRemaining(ms)
    setRun(data)
    if (data.questions.length) setPosition((n) => Math.min(n, data.questions.length - 1))
    setStatus(running.current ? 'Đã lưu' : 'Đã tạm dừng')
  }
  function failed(err: unknown) {
    if (err instanceof ApiError && err.status > 0 && err.status < 500) {
      blocked.current = true
      setIssue(
        err.status === 409 ? 'Dữ liệu trên máy chủ đã thay đổi. Tải lại để xem bản mới nhất.' : err.message,
      )
      setStatus('Cần kiểm tra')
    } else setStatus('Mất kết nối · Đang thử lại')
  }
  // Serialize writes and keep edits typed during an in-flight request at the next answer version.
  async function flush() {
    if (saving.current || blocked.current || !running.current || !alive.current) return
    saving.current = true
    ++sequence.current
    try {
      while (alive.current && running.current) {
        const entry = Object.entries(pending.current)[0]
        if (!entry) break
        const [qid, body] = entry
        setStatus('Đang lưu…')
        const saved = await api<Answer>(base + '/answers/' + qid, { method: 'PUT', body, timeout: 7000 })
        if (!alive.current) return
        if (body === pending.current[qid]) delete pending.current[qid]
        else if (pending.current[qid])
          pending.current[qid] = { ...pending.current[qid], version: saved.version }
        updateCache()
        setRun(
          (r) =>
            r && { ...r, questions: r.questions.map((q) => (q.id === qid ? { ...q, answer: saved } : q)) },
        )
      }
      if (alive.current) setStatus('Đã lưu')
    } catch (e) {
      if (alive.current) failed(e)
    } finally {
      saving.current = false
    }
  }
  async function refresh() {
    if (saving.current || busy || !alive.current || loading.current === sequence.current || !navigator.onLine)
      return
    const seq = ++sequence.current
    loading.current = seq
    try {
      const data = await api<Run>(base, { timeout: 8000 })
      if (seq !== sequence.current || !alive.current) return
      if (data.status === 'SUBMITTED') {
        done()
        return
      }
      if (blocked.current) return
      accept(data)
      if (data.status === 'ACTIVE' && Object.keys(pending.current).length) void flush()
    } catch (e) {
      if (seq === sequence.current && alive.current) failed(e)
    } finally {
      if (loading.current === seq) loading.current = null
    }
  }
  sync.current = () => {
    void refresh()
  }
  useEffect(() => {
    alive.current = true
    try {
      pending.current = JSON.parse(sessionStorage.getItem(cache) || '{}')
      setPosition(Math.max(0, Number(sessionStorage.getItem(cache + ':index')) || 0))
    } catch {
      pending.current = {}
    }
    const reconnect = () => sync.current()
    const offline = () => setStatus('Mất kết nối · Đang thử lại')
    reconnect()
    const timer = window.setInterval(() => {
      if (running.current)
        setRemaining(Math.max(0, clock.current.ms - (performance.now() - clock.current.at)))
    }, 250)
    let ticks = 0
    const poll = window.setInterval(() => {
      const expired = running.current && clock.current.ms <= performance.now() - clock.current.at
      if (
        ++ticks % 6 === 0 ||
        expired ||
        (!running.current && !blocked.current) ||
        Object.keys(pending.current).length
      )
        reconnect()
    }, 2500)
    window.addEventListener('online', reconnect)
    window.addEventListener('offline', offline)
    window.addEventListener('focus', reconnect)
    document.addEventListener('visibilitychange', reconnect)
    return () => {
      alive.current = false
      ++sequence.current
      clearInterval(poll)
      clearInterval(timer)
      window.removeEventListener('online', reconnect)
      window.removeEventListener('offline', offline)
      window.removeEventListener('focus', reconnect)
      document.removeEventListener('visibilitychange', reconnect)
    }
  }, [cache])
  const questions = run?.questions.map((q) => ({ ...q, answer: pending.current[q.id] ?? q.answer })) ?? []
  const dirty = Object.keys(pending.current).length > 0
  function choose(n: number) {
    setPosition(n)
    sessionStorage.setItem(cache + ':index', String(n))
  }
  function answer(change: Partial<Answer>) {
    const q = questions[position]
    if (!q || busy || blocked.current || remaining <= 0) return
    pending.current[q.id] = { ...(pending.current[q.id] ?? q.answer), ...change }
    updateCache()
    setRun((r) => r && { ...r })
    if (!navigator.onLine) {
      setStatus('Mất kết nối · Đang thử lại')
      return
    }
    void flush()
  }
  async function act(action: Action) {
    if (!run || busy || (dirty && action !== 'resume') || saving.current || blocked.current) return
    setBusy(true)
    ++sequence.current
    const name = action + ':' + run.version
    if (actionKey.current.name !== name) actionKey.current = { name, key: crypto.randomUUID() }
    const clientKey = actionKey.current.key
    try {
      if (action === 'submit') {
        await api<Result>(base + '/submit', { method: 'POST', body: { clientKey }, timeout: 12000 })
        if (alive.current) done()
      } else {
        const data = await api<Run>(base + '/' + action, {
          method: 'POST',
          body: { clientKey, version: run.version },
          timeout: 10000,
        })
        if (alive.current) {
          accept(data)
          if (data.status === 'ACTIVE' && dirty) void flush()
        }
      }
    } catch (e) {
      failed(e)
      window.setTimeout(() => sync.current(), 500)
    } finally {
      setBusy(false)
    }
  }
  function retry() {
    blocked.current = false
    setIssue('')
    pending.current = {}
    updateCache()
    void refresh()
  }
  return { run, questions, position, choose, remaining, answer, act, status, busy, dirty, issue, retry }
}
