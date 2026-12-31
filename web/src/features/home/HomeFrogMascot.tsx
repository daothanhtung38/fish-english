import { useEffect, useId, useState } from 'react'

type Quote = {
  full: string
  lines: readonly [string, string]
}

const messages: readonly Quote[] = [
  {
    full: 'Tôi ước gì mình bớt đẳng cấp hơn 1 chút',
    lines: ['Tôi ước gì mình bớt', 'đẳng cấp hơn 1 chút'],
  },
  {
    full: 'Để sống hòa bình thì tốt biết bao',
    lines: ['Để sống hòa bình', 'thì tốt biết bao'],
  },
]

const TYPE_MS = 78
const HOLD_MS = 2600

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function HomeFrogMascot() {
  const clipId = useId()
  const eyesClipId = useId()
  const lidGradId = useId()
  const [index, setIndex] = useState(0)
  const quote = messages[index]
  const message = quote.full
  const [visibleCount, setVisibleCount] = useState(() => (prefersReducedMotion() ? message.length : 0))

  useEffect(() => {
    if (prefersReducedMotion()) {
      setVisibleCount(message.length)
      return
    }
    setVisibleCount(0)
  }, [index, message.length])

  useEffect(() => {
    if (prefersReducedMotion()) return

    if (visibleCount < message.length) {
      const timer = window.setTimeout(() => {
        setVisibleCount((count) => count + 1)
      }, TYPE_MS)
      return () => window.clearTimeout(timer)
    }

    const hold = window.setTimeout(() => {
      setIndex((current) => (current + 1) % messages.length)
    }, HOLD_MS)
    return () => window.clearTimeout(hold)
  }, [visibleCount, message.length])

  const [line1, line2] = quote.lines
  const displayed = message.slice(0, visibleCount)
  const typing = visibleCount < message.length
  const typedLine1 = line1.slice(0, Math.min(visibleCount, line1.length))
  // Skip the single space between line1 and line2 when computing line2's slice.
  const line2Count = Math.max(0, visibleCount - line1.length - 1)
  const typedLine2 = line2.slice(0, line2Count)
  const caretOnLine1 = typing && visibleCount <= line1.length
  const caretOnLine2 = typing && visibleCount > line1.length

  function nextMessage() {
    setIndex((current) => (current + 1) % messages.length)
  }

  return (
    <div className="home-pond-scene">
      <svg
        className="home-pond-waves"
        viewBox="0 0 800 120"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path
          className="home-wave home-wave-back"
          d="M0,74 C130,44 260,96 400,66 C540,36 670,86 800,56 L800,120 L0,120 Z"
        />
        <path
          className="home-wave home-wave-front"
          d="M0,90 C150,68 280,108 430,84 C580,60 690,100 800,78 L800,120 L0,120 Z"
        />
      </svg>

      <button
        type="button"
        className="home-frog-stage"
        onClick={nextMessage}
        aria-label="Đổi câu thoại của ếch"
        title="Bấm để đổi câu thoại"
      >
        <svg className="home-frog-original" viewBox="144 12 288 300" aria-hidden="true" focusable="false">
          <defs>
            {/* The outline follows the white border in the original 576 × 324 image. */}
            <clipPath id={clipId}>
              <path
                d="M168 212 C125 183 156 82 198 75
                C214 23 257 -5 308 30 C338 10 380 12 388 55
                Q410 61 414 71 Q423 74 423 81 Q431 85 428 93
                Q432 101 423 108 Q423 116 412 118 Q405 131 394 135
                Q412 148 412 168 Q425 181 406 191 Q411 212 384 211
                Q372 225 354 230 Q371 237 371 257
                C369 277 304 284 250 280 L248 301
                C244 318 182 313 182 289 L183 269
                C164 264 143 255 146 241 Q150 219 168 212 Z"
              />
            </clipPath>
            <clipPath id={eyesClipId}>
              <path d="M250 100 C270 76 317 75 341 91 C340 116 280 124 250 100 Z" />
              <path d="M338 101 C356 76 406 75 426 96 C423 118 358 121 338 101 Z" />
            </clipPath>
            <linearGradient id={lidGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#5a943c" />
              <stop offset="100%" stopColor="#487c2f" />
            </linearGradient>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <image href="/assets/home-frog-original.png" width="576" height="324" />
            <g clipPath={`url(#${eyesClipId})`}>
              <g className="frog-eyelids">
                <rect x="246" y="70" width="186" height="56" fill={`url(#${lidGradId})`} />
                <path
                  d="M251 110 Q296 121 340 107 M339 108 Q383 119 425 106"
                  fill="none"
                  stroke="#1c2a16"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </g>
            </g>
          </g>
        </svg>
        <span className="frog-speech" key={index} aria-hidden="true">
          <span className="frog-speech-lines" lang="vi">
            <span className="frog-speech-line">
              <span className="frog-speech-line-ghost">{line1}</span>
              <span className="frog-speech-line-typed">
                {typedLine1}
                {caretOnLine1 && <i className="frog-speech-caret" />}
              </span>
            </span>
            <span className="frog-speech-line">
              <span className="frog-speech-line-ghost">{line2}</span>
              <span className="frog-speech-line-typed">
                {typedLine2}
                {caretOnLine2 && <i className="frog-speech-caret" />}
              </span>
            </span>
          </span>
          <span className="frog-speech-text sr-only" lang="vi">
            {displayed}
          </span>
        </span>
      </button>
      <span className="sr-only" aria-live="polite" aria-atomic="true" lang="vi">
        {message}
      </span>
    </div>
  )
}
