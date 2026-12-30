import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Headphones, Volume2 } from 'lucide-react'
import type { CatalogPage, LessonCardData } from '../../api/catalog'
import { normalize, photo } from '../professional/screens'
import { speak } from '../professional/Session'

interface SampleLesson extends LessonCardData {
  sentences: [string, string][]
}
function lesson(
  slug: string,
  title: string,
  summary: string,
  cefr: LessonCardData['cefr'],
  cover: string,
  duration: number,
  topic: string,
  seq: number,
  sentences: [string, string][],
): SampleLesson {
  const id = '72fb0755-d99c-49ee-8910-78f560e25ea' + seq
  return {
    slug,
    id,
    revisionId: id,
    title,
    summary,
    cefr,
    coverUrl: photo(cover),
    durationMs: duration * 1000,
    segmentCount: sentences.length,
    tier: 'FREE',
    locked: false,
    topicSlugs: [topic],
    modes: ['dictation', 'shadowing'],
    sentences,
  }
}
const samples = [
  lesson('the-last-train-home', 'The last train home', 'Kể chuyện', 'A2', 'train', 324, 'travel', 1, [
    ['What time is the last train home?', 'Chuyến tàu cuối về nhà chạy lúc mấy giờ?'],
    ['It leaves from platform four at ten.', 'Tàu khởi hành lúc mười giờ ở sân ga số bốn.'],
    ['We still have time to buy our tickets.', 'Chúng ta vẫn còn thời gian mua vé.'],
  ]),
  lesson('new-york-after-dark', 'New York after dark', 'Khám phá thành phố', 'B2', 'ny', 492, 'travel', 2, [
    [
      'By the time we arrived, the streets were already glowing.',
      'Khi chúng tôi đến, đường phố đã rực sáng.',
    ],
    [
      'We followed the sound of laughter into a tiny café.',
      'Chúng tôi theo tiếng cười vào một quán cà phê nhỏ.',
    ],
    [
      'It felt like a quiet corner in a city that never sleeps.',
      'Nơi đó như một góc yên tĩnh trong thành phố không bao giờ ngủ.',
    ],
  ]),
  lesson('farmers-market', 'At the farmers’ market', 'Mua sắm', 'A1', 'market', 192, 'daily', 3, [
    ['How much are the apples?', 'Những quả táo này giá bao nhiêu?'],
    ['They are two dollars a kilo.', 'Hai đô la một ký.'],
    ['I would like a kilo, please.', 'Cho tôi một ký nhé.'],
  ]),
]
export const isSample = (id: string) => samples.some((x) => x.id === id)
const priority = [
  'coffee-with-a-friend',
  'a-weekend-in-london',
  'my-first-day-at-college',
  'the-last-train-home',
  'new-york-after-dark',
  'the-power-of-a-pause',
  'farmers-market',
  'small-talk-at-work',
  'plans-for-the-weekend',
]
function rank(slug: string) {
  const index = priority.indexOf(slug)
  return index < 0 ? priority.length : index
}
/** Only supplement the small starter catalog. Leave server pagination and failures intact. */
export function withSamples(
  page: CatalogPage | undefined,
  filters: URLSearchParams,
): CatalogPage | undefined {
  if (
    !page ||
    page.hasMore ||
    filters.get('cursor') !== '0' ||
    filters.get('tier') === 'PLUS' ||
    filters.get('tag')
  )
    return page
  const q = normalize(filters.get('q') || ''),
    level = filters.get('level'),
    topic = filters.get('topic'),
    length = filters.get('duration')
  const saved = filters.get('ids')?.split(',').filter(Boolean)
  const missing = samples.filter((s) => {
    if (page.items.some((item) => item.slug === s.slug) || (saved?.length && !saved.includes(s.id)))
      return false
    if ((level && s.cefr !== level) || (topic && !s.topicSlugs.includes(topic))) return false
    const range = s.durationMs < 300000 ? 'under-5' : s.durationMs < 600000 ? '5-10' : 'over-10'
    return (!length || length === range) && normalize(s.title + ' ' + s.summary).includes(q)
  })
  const items = [...page.items, ...missing]
  switch (filters.get('sort')) {
    case 'shortest':
      items.sort((a, b) => a.durationMs - b.durationMs)
      break
    case 'title':
      items.sort((a, b) => a.title.localeCompare(b.title))
      break
    default:
      if (!q) items.sort((a, b) => rank(a.slug) - rank(b.slug))
  }
  return { ...page, items, total: page.total + missing.length }
}
export function SampleLessonPage() {
  const { slug } = useParams()
  const item = samples.find((s) => s.slug === slug)
  const [index, setIndex] = useState(0),
    [answer, setAnswer] = useState(''),
    [checked, setChecked] = useState(false),
    [message, setMessage] = useState('')
  useEffect(() => () => window.speechSynthesis?.cancel(), [])
  if (!item) return <Link to="/topics">Quay lại thư viện</Link>
  const [line, meaning] = item.sentences[index]
  const clean = (value: string) =>
    normalize(value)
      .replace(/[.,?!]/g, '')
      .replace(/\s+/g, ' ')
  const done = index === item.sentences.length - 1
  return (
    <section className="practice-example">
      <Link className="pro-text-link" to="/dictation">
        <ArrowLeft size={16} /> Thư viện Nghe chép
      </Link>
      <div className="page-heading">
        <div>
          <h1>{item.title}</h1>
          <p className="muted">
            Bài mẫu　•　{item.cefr}　•　Câu {index + 1} / {item.sentences.length}
          </p>
        </div>
      </div>
      <div className="sample-definition">
        <div className="sample-cover" style={{ backgroundImage: 'url(' + item.coverUrl + ')' }}>
          <button
            type="button"
            className="btn white"
            onClick={() => {
              if (!speak(line)) setMessage('Trình duyệt chưa hỗ trợ giọng đọc. Hãy chọn Xem đáp án.')
            }}
          >
            <Volume2 size={19} />
            Nghe câu
          </button>
        </div>
        {message && <p role="status">{message}</p>}
        <label>
          <Headphones size={18} />
          Gõ lại câu vừa nghe
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setChecked(true)
          }}
        >
          <textarea
            aria-label="Câu trả lời"
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value)
              setChecked(false)
            }}
          />
          <button type="submit" className="btn primary">
            {answer.trim() ? 'Kiểm tra' : 'Xem đáp án'}
          </button>
        </form>
        {checked && (
          <section role="status">
            <h3>{clean(line) === clean(answer) ? 'Chính xác!' : 'Đáp án'}</h3>
            <p>{line}</p>
            <p className="muted">{meaning}</p>
            {done ? (
              <Link to="/dictation" className="btn primary">
                Hoàn thành
              </Link>
            ) : (
              <button
                className="btn primary"
                onClick={() => {
                  setAnswer('')
                  setChecked(false)
                  setIndex(index + 1)
                }}
              >
                Câu tiếp theo <ArrowRight size={16} />
              </button>
            )}
          </section>
        )}
      </div>
    </section>
  )
}
