import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Bookmark, Check, Search, Volume2, X } from 'lucide-react'
import { vocabulary, type Sense, type LocationInLesson } from '../../api/vocabulary'
import { useWords, useWordRefresh } from './hooks'
import { speak } from '../professional/Session'
import './vocabulary.css'

export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return createPortal(
    <dialog
      aria-label={title}
      ref={ref}
      className="lex lex-dialog"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <header className="lx-row">
          <h2>{title}</h2>
          <button type="button" className="lx-icon" aria-label="Đóng" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}

export function Voice({ sense }: { sense: Sense }) {
  const [error, setError] = useState(false)
  useEffect(() => () => window.speechSynthesis?.cancel(), [sense.id])
  const sounds = sense.pronunciations.length
    ? sense.pronunciations
    : [{ accent: 'en-US', ipa: '', audioUrl: null }]
  return (
    <div className="lx-voice">
      {sounds.map((p) => (
        <button
          type="button"
          key={p.accent}
          aria-label={'Nghe ' + sense.lemma + ' ' + p.accent}
          onClick={() => {
            if (p.audioUrl) void new Audio(p.audioUrl).play().catch(() => setError(true))
            else setError(!speak(sense.lemma, p.accent))
          }}
        >
          <Volume2 size={16} />
          {p.accent === 'en-US' ? 'US' : 'UK'} <span>{p.ipa}</span>
        </button>
      ))}
      {error && <small role="status">Không thể phát âm trên trình duyệt này.</small>}
    </div>
  )
}

export function SaveButton({ sense, place }: { sense: Sense; place?: LocationInLesson }) {
  const refresh = useWordRefresh()
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  async function save() {
    setBusy(true)
    setError('')
    try {
      await vocabulary.save(sense.id, place)
      setSaved(true)
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="lx-save">
      {saved || (!place && sense.saved) ? (
        <Link className="lx-saved" to="/my-vocabulary">
          <Check size={16} />
          {place ? 'Đã lưu câu' : 'Đã lưu'}
        </Link>
      ) : (
        <button type="button" className="lx-btn" disabled={busy} onClick={() => void save()}>
          <Bookmark size={15} />
          {busy ? 'Đang lưu…' : sense.saved ? 'Lưu ngữ cảnh' : 'Lưu từ'}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

export function WordResults({ term, place }: { term: string; place?: LocationInLesson }) {
  const query = useWords(['lookup', term, place?.segmentId ?? ''], () =>
    vocabulary.lookup(term, place?.segmentId),
  )
  if (query.isPending) return <p role="status">Đang tra từ…</p>
  if (query.isError)
    return (
      <p role="alert">
        {query.error.message} <button onClick={() => void query.refetch()}>Thử lại</button>
      </p>
    )
  const senses = query.data
  if (!senses.length)
    return (
      <div className="lx-empty">
        <h3>Chưa có nghĩa cho “{term}”</h3>
        <p>Bạn có thể thêm nghĩa riêng vào sổ tay.</p>
        <Link
          className="lx-btn"
          to={
            '/my-vocabulary?' +
            new URLSearchParams({
              dialog: 'newWord',
              word: term,
              ...(place ? { segment: place.segmentId, token: String(place.tokenIndex) } : {}),
            })
          }
        >
          Thêm từ mới
        </Link>
      </div>
    )
  return (
    <section className="lx-results">
      <div className="lx-lemma">
        <h2 lang="en">{senses[0].lemma}</h2>
        <Voice sense={senses[0]} />
      </div>
      {senses.map((sense, i) => (
        <article key={sense.id} className="lx-meaning">
          <div className="lx-row">
            <span className="lx-tag">
              {i + 1} · {sense.partOfSpeech}
            </span>
            <SaveButton sense={sense} place={place} />
          </div>
          <h3>{sense.gloss}</h3>
          {sense.definition && <p lang="en">{sense.definition}</p>}
          {sense.examples.map((example) => (
            <blockquote key={example} lang="en">
              {example}
            </blockquote>
          ))}
          <small>Nguồn · {sense.source}</small>
        </article>
      ))}
    </section>
  )
}

export function DictionaryPopover({
  word,
  place,
  line,
  close,
}: {
  word: string
  place: LocationInLesson
  line: string
  close: () => void
}) {
  return (
    <Dialog title="Tra từ trong câu" close={close}>
      <p lang="en" className="lx-excerpt">
        {line}
      </p>
      <WordResults term={word} place={place} />
      <Link className="lx-link" to={'/dictionary?q=' + encodeURIComponent(word)}>
        <Search size={15} /> Mở từ điển
      </Link>
    </Dialog>
  )
}

export function WordLine({
  text,
  segmentId,
  onLookup,
}: {
  text: string
  segmentId: string
  onLookup?: () => void
}) {
  const [choice, select] = useState<{ index: number; word: string }>()
  const pieces = text.normalize('NFKC').split(/([\p{L}\p{N}]+(?:['’‘ʼ][\p{L}\p{N}]+)*)/gu)
  return (
    <>
      {pieces.map((part, i) =>
        i % 2 === 0 ? (
          part
        ) : (
          <button
            key={i}
            type="button"
            className="lx-token"
            title={'Tra từ ' + part}
            onClick={() => {
              onLookup?.()
              select({ word: part, index: (i - 1) / 2 })
            }}
          >
            {part}
          </button>
        ),
      )}
      {choice && (
        <DictionaryPopover
          word={choice.word}
          line={text}
          place={{ segmentId, tokenIndex: choice.index }}
          close={() => select(undefined)}
        />
      )}
    </>
  )
}
