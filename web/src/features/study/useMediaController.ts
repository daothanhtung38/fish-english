import { useEffect, useRef, useState } from 'react'
import type { Cue } from '../../api/study'
import { cueAt } from './timing'

export type PlaybackMode = 'sentence' | 'loop' | 'continuous'
export function useMediaController(
  cues: Cue[],
  selected: number,
  select: (index: number) => void,
  speed: number,
  mode: PlaybackMode,
  initialMs?: number,
) {
  const ref = useRef<HTMLMediaElement | null>(null)
  const [ms, setMs] = useState(initialMs ?? cues[selected].startMs)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')
  const cue = cues[selected]
  const target = useRef(cue)
  const serial = useRef(0)

  function seek(time: number) {
    const media = ref.current
    if (!media) return
    media.currentTime = time / 1000
    setMs(time)
  }
  function pause() {
    serial.current++
    ref.current?.pause()
    setPlaying(false)
  }
  function play(index = selected, restart = false) {
    const media = ref.current
    if (!media) return
    const next = cues[index]
    target.current = next
    if (restart || media.currentTime * 1000 < next.startMs || media.currentTime * 1000 >= next.endMs)
      seek(next.startMs)
    media.playbackRate = speed
    const request = ++serial.current
    setError('')
    media.play().catch(() => {
      if (request === serial.current) setError('Chưa phát được âm thanh. Hãy kiểm tra kết nối và thử lại.')
    })
  }
  function choose(index: number, autoplay = false) {
    if (!cues[index]) return
    pause()
    target.current = cues[index]
    select(index)
    if (autoplay) play(index, true)
    else seek(cues[index].startMs)
  }
  function scrub(time: number) {
    pause()
    seek(time)
    const index = cueAt(cues, time)
    if (index >= 0) {
      target.current = cues[index]
      select(index)
    }
  }

  useEffect(() => {
    const media = ref.current!
    media.playbackRate = speed
  }, [speed])
  useEffect(() => {
    const media = ref.current!
    let frame = 0
    // Always read the media clock. A playback-rate change or seek must not invalidate a wall timer.
    const sync = () => {
      const at = Math.round(media.currentTime * 1000)
      const current = target.current
      if (
        mode !== 'continuous' &&
        at >= current.endMs &&
        (!media.paused || (media.ended && mode === 'loop'))
      ) {
        if (mode === 'loop') {
          seek(current.startMs)
          if (media.paused) void media.play().catch(() => setError('Không thể lặp câu.'))
        } else {
          pause()
          if (at !== current.endMs) seek(current.endMs)
          else setMs(at)
        }
        return
      }
      if (mode === 'continuous' && !media.paused) {
        const index = cueAt(cues, at)
        if (index >= 0 && cues[index] !== current) {
          target.current = cues[index]
          select(index)
        }
      }
      setMs(at)
    }
    const tick = () => {
      sync()
      if (!media.paused) frame = requestAnimationFrame(tick)
    }
    const start = () => {
      setPlaying(true)
      cancelAnimationFrame(frame)
      tick()
    }
    const stop = () => {
      setPlaying(false)
      cancelAnimationFrame(frame)
    }
    const fail = () => {
      stop()
      setError('Không tải được nguồn nghe. Bản nháp của bạn vẫn được giữ.')
    }
    media.addEventListener('playing', start)
    media.addEventListener('waiting', stop)
    media.addEventListener('pause', stop)
    media.addEventListener('timeupdate', sync)
    media.addEventListener('ended', sync)
    media.addEventListener('error', fail)
    if (!media.paused) start()
    return () => {
      cancelAnimationFrame(frame)
      media.removeEventListener('playing', start)
      media.removeEventListener('waiting', stop)
      media.removeEventListener('pause', stop)
      media.removeEventListener('timeupdate', sync)
      media.removeEventListener('ended', sync)
      media.removeEventListener('error', fail)
    }
  }, [cues, mode, select])
  useEffect(() => {
    const media = ref.current!
    const loaded = () => seek(initialMs ?? target.current.startMs)
    if (media.readyState >= 1) loaded()
    else media.addEventListener('loadedmetadata', loaded, { once: true })
    return () => {
      serial.current++
      media.pause()
      media.removeEventListener('loadedmetadata', loaded)
    }
  }, [])
  return {
    ref,
    ms,
    playing,
    error,
    active: cueAt(cues, ms),
    pause,
    choose,
    scrub,
    replay: () => play(selected, true),
    toggle: () => (playing ? pause() : play()),
    reload: () => {
      setError('')
      ref.current?.load()
    },
  }
}
export type MediaController = ReturnType<typeof useMediaController>
