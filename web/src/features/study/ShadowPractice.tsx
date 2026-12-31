import { Speech } from '../assessment/Speech'
import { send } from '../pilot/client'
import { WordLine } from '../vocabulary/DictionaryPopover'
import { useEffect, useRef, useState } from 'react'
import { Check, Headphones, Mic, Square, Play, Pause, ShieldCheck, RotateCcw } from 'lucide-react'
import type { Session } from '../../api/study'
import type { MediaController } from './useMediaController'

type Clip = { blob: Blob; key: string; url: string; seconds: number }
type Capture = { stop: (discard?: boolean) => void }
type Phase = 'idle' | 'request' | 'recording' | 'finishing'

export function ShadowPractice({
  room,
  selected,
  player,
  translate,
  onActive,
  mark,
  restart,
  busy,
}: {
  room: Session
  selected: number
  player: MediaController
  translate: boolean
  onActive: (active: boolean) => void
  mark: () => void
  restart: () => void
  busy: boolean
}) {
  const line = room.lines[selected]
  const id = line.segmentId
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState('')
  const [replaying, playing] = useState(false)
  const [elapsed, time] = useState(0)
  const [level, meter] = useState(0)
  const [clips, show] = useState<Record<string, Clip>>({})
  const clip = clips[id]
  const capture = useRef<Capture | null>(null)
  const serial = useRef(0)
  const audio = useRef<HTMLAudioElement>(null)
  const urls = useRef(new Set<string>())
  const recording = phase === 'recording'
  useEffect(() => {
    onActive(recording || replaying)
  }, [recording, replaying, onActive])
  useEffect(() => {
    const allocated = urls.current
    return () => {
      allocated.forEach((url) => URL.revokeObjectURL(url))
      allocated.clear()
    }
  }, [])
  useEffect(() => {
    const el = audio.current
    setPhase('idle')
    playing(false)
    setMessage('')
    const stop = () => {
      if (document.hidden) capture.current?.stop()
    }
    document.addEventListener('visibilitychange', stop)
    return () => {
      serial.current++
      capture.current?.stop(true)
      capture.current = null
      el?.pause()
      document.removeEventListener('visibilitychange', stop)
    }
  }, [id])
  useEffect(() => {
    if (player.playing) {
      audio.current?.pause()
      capture.current?.stop()
    }
  }, [player.playing])

  async function start() {
    if (phase !== 'idle') return
    player.pause()
    audio.current?.pause()
    setMessage('')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.AudioContext) {
      setMessage(
        'Trình duyệt chưa hỗ trợ ghi âm. Hãy dùng HTTPS hoặc localhost trên trình duyệt mới. Bạn vẫn nghe được mẫu.',
      )
      return
    }
    const request = ++serial.current
    setPhase('request')
    let stream: MediaStream | undefined, context: AudioContext | undefined
    let timer = 0
    const release = () => {
      clearInterval(timer)
      stream?.getTracks().forEach((t) => t.stop())
      if (context && context.state !== 'closed') void context.close()
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (request !== serial.current || document.hidden) {
        release()
        if (request === serial.current) setPhase('idle')
        return
      }
      player.pause()
      context = new AudioContext()
      const analyser = context.createAnalyser()
      context.createMediaStreamSource(stream).connect(analyser)
      const buffer = new Float32Array(analyser.fftSize)
      const recorder = new MediaRecorder(stream)
      const chunks: Blob[] = []
      let audible = false,
        discard = false,
        failed = false
      const began = performance.now()
      const stop = (cancel = false) => {
        discard ||= cancel
        if (recorder.state !== 'inactive') {
          if (!discard) setPhase('finishing')
          recorder.stop()
        }
        release()
      }
      capture.current = { stop }
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onerror = () => {
        failed = true
        stop()
      }
      recorder.onstop = () => {
        release()
        if (discard || serial.current !== request) return
        capture.current = null
        setPhase('idle')
        if (failed || !audible || chunks.length === 0) {
          setMessage(
            'Chưa nghe thấy giọng nói. Kiểm tra micro, nói gần hơn rồi thử lại. Bạn vẫn có thể nghe mẫu.',
          )
          return
        }
        const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0].type })
        const url = URL.createObjectURL(blob)
        if (clip) {
          URL.revokeObjectURL(clip.url)
          urls.current.delete(clip.url)
        }
        urls.current.add(url)
        void send('/me/recorded').catch(() => {
          /* Local recording remains available offline. */
        })
        show((prev) => ({
          ...prev,
          [id]: { url, blob, key: crypto.randomUUID(), seconds: (performance.now() - began) / 1000 },
        }))
      }
      recorder.start()
      time(0)
      meter(0)
      setPhase('recording')
      timer = window.setInterval(() => {
        const seconds = (performance.now() - began) / 1000
        analyser.getFloatTimeDomainData(buffer)
        const rms = Math.sqrt(buffer.reduce((sum, v) => sum + v * v, 0) / buffer.length)
        if (rms > 0.005) audible = true
        meter(Math.min(100, Math.round(600 * rms)))
        time(Math.floor(seconds))
        if (seconds >= 60) stop()
      }, 80)
    } catch (error) {
      release()
      if (request !== serial.current) return
      capture.current = null
      setPhase('idle')
      const name = (error as Error).name
      setMessage(
        (name === 'NotAllowedError'
          ? 'Micro đang bị chặn. Hãy cấp quyền trong cài đặt trang web.'
          : name === 'NotFoundError'
            ? 'Không tìm thấy micro. Hãy kết nối thiết bị rồi thử lại.'
            : 'Không thể ghi âm. Hãy kiểm tra micro và thử lại.') + ' Bạn vẫn có thể nghe mẫu và tự luyện.',
      )
    }
  }
  function compare() {
    const el = audio.current
    if (!el) return
    if (!el.paused) {
      el.pause()
      return
    }
    player.pause()
    el.currentTime = 0
    void el.play().catch(() => setMessage('Không thể phát bản ghi. Hãy ghi lại câu này.'))
  }
  return (
    <div className="sh-practice">
      <div className="sh-label">
        Luyện nhại · Câu {selected + 1}{' '}
        {line.done && (
          <span>
            <Check size={15} /> Đã luyện
          </span>
        )}
      </div>
      <h2 lang="en">
        <WordLine
          key={id}
          text={line.textEn}
          segmentId={id}
          onLookup={() => {
            player.pause()
            audio.current?.pause()
            capture.current?.stop()
          }}
        />
      </h2>
      {translate && <p>{line.translationVi}</p>}
      <div className="sh-controls">
        <button
          className="ds-secondary"
          onClick={() => {
            audio.current?.pause()
            player.replay()
          }}
          disabled={phase !== 'idle'}
        >
          <Headphones size={17} />
          Nghe mẫu
        </button>
        <button
          className={recording ? 'ds-primary is-live' : 'ds-primary'}
          disabled={phase === 'request' || phase === 'finishing'}
          onClick={() => (recording ? capture.current?.stop() : void start())}
        >
          {recording ? <Square size={16} fill="currentColor" /> : <Mic size={18} />}
          {recording
            ? 'Dừng ghi'
            : phase === 'request'
              ? 'Chờ cấp quyền…'
              : phase === 'finishing'
                ? 'Đang xử lý…'
                : clip
                  ? 'Ghi lại'
                  : 'Ghi âm'}
        </button>
        <button className="ds-secondary" onClick={compare} disabled={!clip || phase !== 'idle'}>
          {replaying ? <Pause size={16} /> : <Play size={16} />}
          {replaying ? 'Tạm dừng bản ghi' : 'Bản của tôi'}
          {clip && ' · ' + clip.seconds.toFixed(1) + 's'}
        </button>
        <audio
          ref={audio}
          src={clip?.url}
          onPlay={() => playing(true)}
          onPause={() => playing(false)}
          onEnded={() => playing(false)}
        />
      </div>
      {recording && (
        <div className="sh-meter">
          <meter min={0} max={100} value={level} aria-label="Âm lượng micro" /> {elapsed} / 60 giây
        </div>
      )}
      {message && (
        <p className="ds-error" role="status">
          {message}
        </p>
      )}
      <small>
        <ShieldCheck size={16} /> Mặc định bản ghi chỉ lưu trong tab này. Chỉ gửi lên máy chủ khi bạn đồng ý
        và chọn chấm thử.
      </small>
      {clip && phase === 'idle' && (
        <Speech
          key={clip.url}
          clip={clip}
          session={room.sessionId}
          segment={id}
          remove={() => {
            audio.current?.pause()
            URL.revokeObjectURL(clip.url)
            urls.current.delete(clip.url)
            show((prev) => {
              const copy = { ...prev }
              delete copy[id]
              return copy
            })
          }}
        />
      )}
      <div className="ds-actions">
        {room.done === room.total ? (
          <>
            <strong>Đã luyện đủ {room.total} câu</strong>
            <button className="ds-secondary" onClick={restart} disabled={busy || phase !== 'idle'}>
              <RotateCcw size={15} />
              Luyện lại
            </button>
          </>
        ) : (
          <button className="ds-primary" onClick={mark} disabled={busy || phase !== 'idle'}>
            <Check size={17} />
            {line.done ? 'Đến câu chưa luyện' : 'Hoàn thành câu'}
          </button>
        )}
      </div>
    </div>
  )
}
