import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, BookMarked, ChevronLeft, ChevronRight, Layers, Volume2 } from 'lucide-react'
import { useDeck, useWordRefresh } from '../vocabulary/hooks'
import { vocabulary } from '../../api/vocabulary'
import { speak } from '../professional/Session'
import { pathFor } from '../professional/screens'

export function WordPractice({ day }: { day: number }) {
  const query = useDeck('daily-picks')
  const refresh = useWordRefresh()
  const words = query.data?.groups.flatMap((g) => g.senses) ?? []
  const [saving, setSaving] = useState(false)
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
    setSaving(true)
    report('')
    try {
      await vocabulary.save(sense.id)
      await refresh()
    } catch (e) {
      report((e as Error).message)
    } finally {
      setSaving(false)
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
            <div className="home-heading">
              <h2 id="word-heading">Từ vựng mỗi ngày</h2>
              <div className="word-nav">
                <button type="button" aria-label="Từ trước" onClick={() => change(-1)}>
                  <ChevronLeft size={18} />
                </button>
                <span>
                  {step + 1} / {words.length}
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
            <p lang="en">{example}</p>
            {error && <p role="status">Trình duyệt chưa hỗ trợ phát âm.</p>}
            {saved ? (
              <Link className="home-link" to={pathFor('notebook')}>
                <BookMarked size={16} />
                Đã thêm · Mở sổ tay <ArrowRight size={15} />
              </Link>
            ) : (
              <button type="button" className="home-link" disabled={saving} onClick={() => void save()}>
                <Bookmark size={16} />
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
