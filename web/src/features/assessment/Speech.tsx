import { useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { api } from '../../api/client'
import { type Schema } from '../learning/common'
import { TaskPanel, message } from './Queue'

// Decode only the user's selected local clip. The server accepts mono PCM16 at 16 kHz.
export async function asWav(blob: Blob) {
  const context = new OfflineAudioContext(1, 1, 16000)
  const audio = await context.decodeAudioData(await blob.arrayBuffer())
  if (audio.duration < 0.25 || audio.duration > 61) throw new Error('Hãy ghi từ 0,25 đến 60 giây.')
  // MediaRecorder can flush the last packet slightly after the timer.
  const samples = audio.getChannelData(0).subarray(0, 60 * 16000)
  const bytes = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(bytes.buffer)
  const write = (at: number, str: string) => bytes.set(new TextEncoder().encode(str), at)
  write(0, 'RIFF')
  view.setUint32(4, bytes.length - 8, true)
  write(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 16000, true)
  view.setUint32(28, 32000, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, bytes.length - 44, true)
  samples.forEach((v, i) =>
    view.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(v * 32768))), true),
  )
  let text = ''
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(text)
}
export function Speech({
  clip,
  session,
  segment,
  remove,
}: {
  clip: { blob: Blob; key: string }
  session: string
  segment: string
  remove: () => void
}) {
  const [consent, agree] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [job, setJob] = useState('')
  const uploaded = useRef('')
  async function submit() {
    if (!consent || busy) return
    setBusy(true)
    setError('')
    const base = '/sessions/' + session
    const input = { segmentId: segment, consent: true, clientKey: clip.key }
    try {
      if (!uploaded.current) {
        const wav = await asWav(clip.blob)
        const file = await api<Schema['FileReceipt']>(base + '/recordings', {
          method: 'POST',
          body: { ...input, wav },
        })
        uploaded.current = file.recordingRef
      }
      const result = await api<Schema['QueueReceipt']>(base + '/speech', {
        method: 'POST',
        body: { ...input, recordingRef: uploaded.current },
      })
      setJob(result.jobId)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  async function clear() {
    setBusy(true)
    try {
      await api('/recordings/' + uploaded.current, { method: 'DELETE' })
      uploaded.current = ''
      remove()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="learn as-page as-speech">
      {!job ? (
        <>
          <label className="as-check">
            <input
              type="checkbox"
              checked={consent}
              disabled={busy}
              onChange={(e) => agree(e.target.checked)}
            />{' '}
            Tôi đồng ý gửi bản ghi này để chấm thử thời lượng và âm lượng. Máy chủ tự xóa sau 1 giờ.
          </label>
          <div className="lr-tools">
            <button className="lr-primary" disabled={!consent || busy} onClick={() => void submit()}>
              {busy ? 'Đang gửi…' : 'Chấm thử bản ghi'}
            </button>
            {uploaded.current && (
              <button disabled={busy} onClick={() => void clear()}>
                Xóa cả hai bản
              </button>
            )}
            <button disabled={busy} onClick={remove}>
              <Trash2 /> Xóa bản trên máy
            </button>
          </div>
        </>
      ) : (
        <>
          <TaskPanel id={job} />
          <button onClick={remove}>Xóa bản trên máy</button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
