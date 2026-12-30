import { createContext, useContext, useState, type ReactNode, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { label, normalize, pathFor, screens, type Block } from './screens'

type Entries = Record<string, string>
type Phrase = { word: string; meaning: string; example: string }
interface Samples {
  words: Phrase[]
  messages: string[]
  post?: string
  notes?: string
  review?: string
}
interface SampleStore {
  data: Samples
  patch: (values: Partial<Samples>) => void
}
const SampleContext = createContext<SampleStore | null>(null)
export function SampleProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Samples>({ words: [], messages: [] })
  return (
    <SampleContext.Provider value={{ data, patch: (values) => setData((old) => ({ ...old, ...values })) }}>
      {children}
    </SampleContext.Provider>
  )
}
export function useSamples() {
  return useContext(SampleContext)!
}

export const vocabulary = [
  ['window', 'cửa sổ', 'Could we get a table by the window?'],
  ['by the window', 'cạnh cửa sổ', 'Could we get a table by the window?'],
  ['order', 'gọi món', 'Are you ready to order?'],
  ['takeaway', 'đồ mang đi', 'Can I get a takeaway coffee?'],
  ['receipt', 'hóa đơn', 'Could I have a receipt, please?'],
  ['regular', 'thường xuyên', 'She is a regular customer.'],
  ['reservation', 'đặt chỗ', 'I have a reservation for two.'],
  ['a table for two', 'bàn dành cho hai người', 'A table for two, please.'],
  ['narrow', 'hẹp', 'The path is very narrow.'],
  ['path', 'lối mòn', 'Follow this path through the trees.'],
  ['forest', 'khu rừng', 'The forest was quiet.'],
  ['wooden', 'bằng gỗ', 'He opened the wooden door.'],
]
export function speak(text: string, region = 'en-US') {
  if (!('speechSynthesis' in window)) return false
  speechSynthesis.cancel()
  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = region
  speech.rate = 0.85
  speechSynthesis.speak(speech)
  return true
}
export function usePage(id: string, close?: () => void) {
  const nav = useNavigate(),
    location = useLocation()
  const { user } = useAuth()
  const store = useSamples()
  const [fields, setFields] = useState<Entries>({})
  const [picks, setPicks] = useState<Entries>({})
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [term, setTerm] = useState('window')
  const level = picks.level || user?.preferences.cefr || 'B1'
  const nonEmpty = Object.values(fields)
    .map((x) => x.trim())
    .filter(Boolean)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3600)
    return () => clearTimeout(timer)
  }, [notice])
  function choose(group: string, value: string) {
    setPicks((old) => ({ ...old, [group]: value }))
  }
  function change(key: string, value: string) {
    setFields((old) => ({ ...old, [key]: value }))
  }
  function action(n: Block, group: string) {
    const name = n.name || '',
      text = label(n).trim(),
      to = n.to
    if (n.ic === 'x' && close) {
      close()
      return
    }
    if (id === 'dict' && (text === 'Tra nghĩa' || n.type === 'row')) {
      if (n.type === 'row') change('window', name.slice(6).trim())
      setTerm(n.type === 'row' ? name.slice(6).trim() : fields['window']?.trim() || 'window')
      return
    }
    if (id === 'dict' && (text.startsWith('UK') || text.startsWith('US'))) {
      if (!speak(term, text.startsWith('UK') ? 'en-GB' : 'en-US'))
        setNotice('Trình duyệt chưa hỗ trợ đọc từ.')
      return
    }
    if (n.type === 'choice' && (!to || to === id || to === 'mobExamResult' || to === 'won')) {
      choose('answer', name)
      if (id === 'quiz')
        setNotice(
          name === 'Đáp án We' ? 'Chính xác! Anna and I = We.' : 'Hãy chọn đại từ thay cho Anna and I.',
        )
      if (id === 'g0')
        setNotice(name === 'Đáp án Đặt chỗ' ? 'Chính xác!' : 'Reservation có nghĩa là đặt chỗ.')
      return
    }
    if ((n.type === 'symbol' && name.includes('volume-2')) || n.ic === 'volume-2') {
      if (!speak(id.startsWith('mob') ? 'takeaway' : 'by the window'))
        setNotice('Trình duyệt chưa hỗ trợ đọc từ.')
      return
    }
    if (id === 'newWord' && to === 'notebook') {
      const word = fields['by the window'] ?? 'by the window',
        meaning = fields['cạnh cửa sổ'] ?? 'cạnh cửa sổ'
      if (!word.trim() || !meaning.trim()) {
        setNotice('Hãy nhập từ và nghĩa tiếng Việt.')
        return
      }
      store.patch({
        words: [
          {
            word,
            meaning,
            example: fields['Could we get a table by the window?'] ?? 'Could we get a table by the window?',
          },
          ...store.data.words.filter((x) => x.word !== word),
        ],
      })
    }
    if (id === 'dict' && text === 'Lưu từ') {
      const entry = vocabulary.find(([word]) => normalize(word) === normalize(term)) || vocabulary[0]
      const [word, meaning, example] = entry
      store.patch({ words: [{ word, meaning, example }, ...store.data.words.filter((x) => x.word !== word)] })
    }
    if (id === 'compose' && text === 'Đăng bài') store.patch({ post: nonEmpty.join(' · ') })
    if (id === 'reviewForm' && to === 'feedback') store.patch({ review: nonEmpty.join(' ') })
    if (id === 'notes' && to === 'listenActive') store.patch({ notes: nonEmpty.join(' ') })
    if (['chat', 'mobChat', 'call', 'post'].includes(id) && text === 'Gửi') {
      const message = nonEmpty.at(-1)
      if (!message) {
        setNotice('Hãy nhập nội dung trước khi gửi.')
        return
      }
      store.patch({ messages: [...store.data.messages, message].slice(-5) })
      setFields({})
      setNotice('Đã thêm vào hội thoại mẫu.')
      return
    }
    if (id === 'contact' && text.includes('Gửi')) {
      setNotice('Bản thử nghiệm chỉ xem trước yêu cầu, chưa gửi email.')
      return
    }
    if (id === 'filter' && to === 'topic') {
      const params = new URLSearchParams()
      Object.values(picks).forEach((v) => {
        if (/^[ABC][12]$/.test(v)) params.set('level', v)
        if (v.includes('phút'))
          params.set('duration', v.includes('Dưới') ? 'under-5' : v.includes('Trên') ? 'over-10' : '5-10')
      })
      nav('/topics?' + params.toString())
      return
    }
    if (id === 'import' && to === 'processing' && !nonEmpty.length) {
      setNotice('Hãy dán một liên kết video để xem thử.')
      return
    }
    if (id === 'controls' && text === 'Lưu cài đặt' && close) {
      close()
      return
    }
    if (n.ic === 'star') {
      choose('rating', String(n.x))
      return
    }
    if (text === 'Làm lại') {
      change('Bài viết', '')
      return
    }
    if (
      text === 'Nghe lại' ||
      ['circle-play', 'rotate-ccw', 'play'].includes(n.ic || '') ||
      name === 'Phát' ||
      name === 'Điều khiển phát'
    ) {
      if (
        !speak(
          id === 'story'
            ? 'One morning, Mia found a tiny key under a tree.'
            : 'Could we get a table by the window?',
        )
      )
        setNotice('Trình duyệt chưa hỗ trợ đọc câu.')
      return
    }
    if (id === 'path' && n.type === 'button' && n.y > 60) {
      choose('level', text.slice(0, 2))
      return
    }
    if (id === 'vocab' && n.type === 'button' && n.y > 60) {
      choose('filter', text)
      setQuery('')
      return
    }
    if (
      n.type === 'button' &&
      ['channels', 'tags', 'decks', 'grammar', 'mine', 'notebook', 'deck'].includes(id) &&
      n.y > 60 &&
      (!to || to === id || id === 'notebook' || id === 'deck')
    ) {
      choose('filter', text)
      return
    }
    if (close && to && pathFor(to) === location.pathname) {
      close()
      return
    }
    if (!to || to === id || (pathFor(to) === location.pathname && screens[to]?.kind !== 'dialog')) {
      choose(group, text || name)
      if (n.type === 'row' || n.type === 'icon' || n.type === 'text')
        setNotice(text || 'Đã chọn trong bản mẫu.')
      return
    }
    if (screens[to]?.kind === 'dialog') {
      const params = new URLSearchParams(location.search)
      params.set('dialog', to)
      nav({ pathname: location.pathname, search: params.toString() }, { replace: !!close })
    } else nav(pathFor(to), { replace: !!close })
  }
  function display(text: string) {
    const prefs = user?.preferences
    if (!user || !prefs) return text
    return text
      .replaceAll('Tùng Đào', user.displayName)
      .replaceAll('Tùng (bạn)', user.displayName + ' (bạn)')
      .replace('Chào buổi sáng, Tùng', 'Chào buổi sáng, ' + user.displayName)
      .replace('Lộ trình giao tiếp B1', 'Lộ trình giao tiếp ' + level)
      .replace('Mục tiêu 20 phút', 'Mục tiêu ' + prefs.dailyMinutes + ' phút')
  }
  return {
    id,
    fields,
    level,
    picks,
    query,
    setQuery,
    notice,
    change,
    choose,
    action,
    display,
    term,
    setTerm,
    setNotice,
    close,
  }
}
export const PageContext = createContext<ReturnType<typeof usePage> | null>(null)
export const useSession = () => useContext(PageContext)!
