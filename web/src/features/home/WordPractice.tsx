import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, BookMarked, ChevronLeft, ChevronRight, Layers, Volume2 } from 'lucide-react'
import { useDeck, useSaveWordMutation } from '../vocabulary/hooks'
import { speak } from '../professional/Session'
import { pathFor } from '../professional/screens'

function WordExample({ example, word }: { example: string; word: string }) {
  const start = example.toLowerCase().indexOf(word.toLowerCase())
  if (start < 0) return example
  const end = start + word.length
  return (
    <>
      {example.slice(0, start)}
      <mark>{example.slice(start, end)}</mark>
      {example.slice(end)}
    </>
  )
}

export function WordPractice({ day }: { day: number }) {
  const query = useDeck('daily-picks')
  const saveMutation = useSaveWordMutation()
  const words = query.data?.groups.flatMap((g) => g.senses) ?? []
  const [problem, report] = useState('')
  const [step, setStep] = useState(0)
  const [error, setError] = useState(false)
  const sense = words[(day - 1 + step) % words.length]
  const word = sense?.lemma
  useEffect(() => () => window.speechSynthesis?.cancel(), [word])
  const saved = sense?.saved,
    ipa = sense?.pronunciations[0]?.ipa,
    meaning = sense?.gloss,
    example = sense?.examples[0]
  async function save() {
    report('')
    try {
      await saveMutation.mutateAsync({ senseId: sense.id })
    } catch (e) {
      report((e as Error).message)
    }
  }
  function change(delta: number) {
    setError(false)
    setStep((old) => (old + delta + words.length) % words.length)
  }
  return (
    <div className="home-extras">
      <section className="home-word" aria-labelledby="word-heading">
        {query.isPending ? (
          <p role="status">Đang tải từ vựng…</p>
        ) : !sense ? (
          <p role="alert">
            Chưa có từ hôm nay. <button onClick={() => void query.refetch()}>Thử lại</button>
          </p>
        ) : (
          <>
            <img
              className="home-word-art"
              src="/assets/daily-flashcards.webp"
              alt=""
              loading="lazy"
              width={416}
              height={416}
            />
            <div className="home-heading">
              <h2 id="word-heading">Từ vựng mỗi ngày</h2>
              <div className="word-nav">
                <button type="button" aria-label="Từ trước" onClick={() => change(-1)}>
                  <ChevronLeft size={18} />
                </button>
                <span>
                  <strong>{step + 1}</strong> / {words.length}
                </span>
                <button type="button" aria-label="Từ tiếp theo" onClick={() => change(1)}>
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
            <div className="home-word-line" aria-live="polite" aria-atomic="true">
              <strong lang="en">{word}</strong>
              <button
                type="button"
                aria-label={'Nghe phát âm ' + word}
                onClick={() => setError(!speak(word))}
              >
                <Volume2 size={18} />
              </button>
              <span>{ipa}</span>
              <b>{meaning}</b>
            </div>
            {example && (
              <p className="home-example" lang="en">
                <WordExample word={word} example={example} />
              </p>
            )}
            {error && <p role="status">Trình duyệt chưa hỗ trợ phát âm.</p>}
            {saved ? (
              <Link className="home-link" to={pathFor('notebook')}>
                <BookMarked size={16} />
                Đã thêm · Mở sổ tay <ArrowRight size={15} />
              </Link>
            ) : (
              <button
                type="button"
                className="home-link"
                disabled={saveMutation.isPending}
                onClick={() => void save()}
              >
                <Bookmark size={16} aria-hidden="true" />
                Thêm vào sổ tay
              </button>
            )}
            {problem && <p role="alert">{problem}</p>}
          </>
        )}
      </section>
      <section className="home-battle" aria-labelledby="battle-heading">
        <img src="/assets/word-cup.webp" loading="lazy" width="1254" height="1254" alt="" />
        <h2 id="battle-heading">Ôn từ đã lưu</h2>
        <p>Lật thẻ ghi nhớ và tự chọn lịch ôn tiếp theo.</p>
        <Link to={pathFor('review')} className="home-start">
          <Layers size={17} />
          Vào ôn tập
        </Link>
      </section>
    </div>
  )
}
