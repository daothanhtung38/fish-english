import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, BookMarked, ChevronLeft, ChevronRight, Swords, Volume2 } from 'lucide-react'
import { speak, useSamples } from '../professional/Session'
import { pathFor } from '../professional/screens'

const words = [
  ['explore', '/ɪkˈsplɔːr/', 'khám phá', 'We took a day off to explore the island.'],
  ['shore', '/ʃɔːr/', 'bờ biển', 'We walked along the shore at sunset.'],
  ['journey', '/ˈdʒɝː.ni/', 'hành trình', 'The train journey takes two hours.'],
  ['improve', '/ɪmˈpruːv/', 'cải thiện', 'I listen to podcasts to improve my English.'],
  ['confident', '/ˈkɑːn.fə.dənt/', 'tự tin', 'I feel more confident speaking English now.'],
  ['curious', '/ˈkjʊr.i.əs/', 'tò mò', 'I was curious about life under the sea.'],
  ['on board', '/ɑːn bɔːrd/', 'trên tàu', 'All the passengers are on board.'],
]

export function WordPractice({ day }: { day: number }) {
  const { data, patch } = useSamples()
  const [step, setStep] = useState(0)
  const [error, setError] = useState(false)
  const [word, ipa, meaning, example] = words[(day - 1 + step) % words.length]
  const saved = data.words.some((entry) => entry.word === word)
  useEffect(() => () => window.speechSynthesis?.cancel(), [word])
  function change(delta: number) {
    setError(false)
    setStep((old) => (old + delta + words.length) % words.length)
  }
  return (
    <div className="home-extras">
      <section className="home-word" aria-labelledby="word-heading">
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
          <button type="button" aria-label={'Nghe phát âm ' + word} onClick={() => setError(!speak(word))}>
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
          <button
            type="button"
            className="home-link"
            onClick={() => patch({ words: [{ word, meaning, example }, ...data.words] })}
          >
            <Bookmark size={16} />
            Thêm vào sổ tay
          </button>
        )}
      </section>
      <section className="home-battle" aria-labelledby="battle-heading">
        <img src="/assets/word-cup.webp" loading="lazy" width="1254" height="1254" alt="" />
        <h2 id="battle-heading">Đấu từ 1–1</h2>
        <p>So tài cùng bạn bè qua 20 câu hỏi từ vựng.</p>
        <Link to={pathFor('battle')} className="home-start">
          <Swords size={17} />
          Vào đấu
        </Link>
      </section>
    </div>
  )
}
