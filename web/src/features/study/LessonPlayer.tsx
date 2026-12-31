import { useEffect, useRef } from 'react'
import { Pause, Play, SkipBack, SkipForward, RotateCcw, Repeat1, Settings2, X } from 'lucide-react'
import type { Lesson, Session } from '../../api/study'
import type { MediaController } from './useMediaController'
import { clock, rates } from './timing'

export type Settings = Session['playback']
type Options = { settings: Settings; update: (settings: Settings) => void }

function Speed({ settings, update }: Options) {
  return (
    <select
      aria-label="Tốc độ phát"
      value={settings.speed}
      onChange={(e) => update({ ...settings, speed: Number(e.target.value) as Settings['speed'] })}
    >
      {rates.map((n) => (
        <option key={n} value={n}>
          {n}×
        </option>
      ))}
    </select>
  )
}

export function LessonPlayer({
  lesson,
  player,
  selected,
  settings,
  update,
}: { lesson: Lesson; player: MediaController; selected: number } & Options) {
  const { media, coverUrl, segments } = lesson
  const source = {
    src: media.url,
    preload: 'metadata',
    ref: (node: HTMLMediaElement | null) => {
      player.ref.current = node
    },
  }
  return (
    <div className="ds-player">
      <div className={'ds-visual ' + media.kind}>
        {media.kind === 'video' ? (
          <video {...source} playsInline />
        ) : (
          <>
            <img src={coverUrl || '/assets/study.jpg'} alt="" />
            <audio {...source} />
          </>
        )}
        <div className="ds-transport">
          <button
            type="button"
            aria-label="Câu trước"
            disabled={selected === 0}
            onClick={() => player.choose(selected - 1, true)}
          >
            <SkipBack size={19} fill="currentColor" />
          </button>
          <button
            className="ds-play"
            type="button"
            aria-label={player.playing ? 'Tạm dừng' : 'Phát câu'}
            onClick={player.toggle}
          >
            {player.playing ? (
              <Pause size={24} fill="currentColor" />
            ) : (
              <Play size={24} fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            aria-label="Phát câu tiếp theo"
            disabled={selected === segments.length - 1}
            onClick={() => player.choose(selected + 1, true)}
          >
            <SkipForward size={19} fill="currentColor" />
          </button>
        </div>
        <div className="ds-track">
          <span>{clock(player.ms)}</span>
          <input
            aria-label="Tua bài nghe"
            type="range"
            min="0"
            max={media.durationMs}
            step="1"
            value={Math.min(player.ms, media.durationMs)}
            aria-valuetext={clock(player.ms)}
            onChange={(e) => player.scrub(Number(e.target.value))}
          />
          <span>{clock(media.durationMs)}</span>
        </div>
      </div>
      {player.error && (
        <div className="ds-error" role="alert">
          {player.error}{' '}
          <button type="button" onClick={player.reload}>
            Tải lại
          </button>
        </div>
      )}
      <div className="ds-tools">
        <button type="button" onClick={player.replay} title="Ctrl + Enter">
          <RotateCcw size={16} /> Nghe lại
        </button>
        <button
          type="button"
          aria-pressed={settings.mode === 'loop'}
          onClick={() => update({ ...settings, mode: settings.mode === 'loop' ? 'sentence' : 'loop' })}
        >
          <Repeat1 size={17} /> Lặp câu
        </button>
        <Speed settings={settings} update={update} />
      </div>
    </div>
  )
}

export function StudySettings({
  settings,
  update,
  close,
  shadow,
}: Options & { close: () => void; shadow?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={dialog} aria-labelledby="ds-settings-title" className="ds-dialog" onCancel={close}>
      <div className="ds-row">
        <h2 id="ds-settings-title">
          <Settings2 size={20} /> Cài đặt luyện tập
        </h2>
        <button aria-label="Đóng cài đặt" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <label>
        Tốc độ phát <Speed settings={settings} update={update} />
      </label>
      <label>
        Cách phát{' '}
        <select
          value={settings.mode}
          onChange={(e) => update({ ...settings, mode: e.target.value as Settings['mode'] })}
        >
          <option value="sentence">Dừng sau mỗi câu</option>
          <option value="loop">Lặp một câu</option>
          <option value="continuous">Nghe liên tục</option>
        </select>
      </label>
      <label>
        Ngôn ngữ lời thoại
        <select
          value={settings.translation ? 'vi' : 'en'}
          onChange={(e) => update({ ...settings, translation: e.target.value === 'vi' })}
        >
          <option value="vi">Anh – Việt</option>
          <option value="en">Chỉ tiếng Anh</option>
        </select>
      </label>
      {!shadow && (
        <>
          <h3>Phím tắt</h3>
          <p>
            Phát hoặc dừng <kbd>Alt + P</kbd>
          </p>
          <p>
            Nghe lại <kbd>Ctrl + Enter</kbd>
          </p>
          <p>
            Đổi câu <kbd>Ctrl + ← / →</kbd>
          </p>
          <p>
            Kiểm tra câu đang nhập <kbd>Enter</kbd>
          </p>
        </>
      )}
      <button className="ds-primary" onClick={close}>
        Xong
      </button>
    </dialog>
  )
}
