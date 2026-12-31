import { Link, NavLink, useLocation, useParams } from 'react-router-dom'
import { BookMarked, BookOpen, Layers, Search, Users } from 'lucide-react'
import { useDashboard } from '../study/useProgress'
import { DeckLibrary, DeckView } from './Decks'
import { Dictionary, Notebook } from './Notebook'
import { ReviewCenter, Flashcards } from './Review'
import './vocabulary.css'

const tabs = [
  ['/vocabulary', 'Bộ thẻ', Layers],
  ['/my-vocabulary', 'Sổ tay của tôi', BookMarked],
  ['/vocabulary/community', 'Cộng đồng', Users],
  ['/dictionary', 'Từ điển', Search],
  ['/review', 'Ôn tập', BookOpen],
] as const

export default function Vocabulary() {
  const { pathname } = useLocation()
  const { slug } = useParams()
  const { data } = useDashboard()
  const reviewing = pathname.startsWith('/review')
  const cards = pathname.startsWith('/review/cards')
  const community = pathname === '/vocabulary/community'
  return (
    <div className={cards ? 'lex lx-page lx-playing' : 'lex lx-page'}>
      <header className="lx-row">
        <h1>
          {reviewing
            ? cards
              ? 'Học flashcard'
              : 'Trung tâm ôn tập'
            : pathname === '/dictionary'
              ? 'Từ điển Anh – Việt'
              : 'Từ vựng'}
        </h1>
        {!reviewing && (
          <Link className="lx-btn main" to="/review">
            <BookOpen size={17} />
            {data?.due.length ? 'Ôn ' + data.due.length + ' thẻ' : 'Ôn tập'}
          </Link>
        )}
      </header>
      <nav aria-label="Học từ vựng">
        {tabs.map(([to, name, Icon]) => (
          <NavLink
            end={to !== '/review'}
            to={to}
            key={to}
            className={({ isActive }) => (isActive || (slug && to === '/vocabulary') ? 'selected' : '')}
          >
            <Icon size={16} />
            {name}
          </NavLink>
        ))}
      </nav>
      {cards ? (
        <Flashcards />
      ) : reviewing ? (
        <ReviewCenter />
      ) : community ? (
        <DeckLibrary key="community" community />
      ) : slug ? (
        <DeckView slug={slug} />
      ) : pathname === '/dictionary' ? (
        <Dictionary />
      ) : pathname === '/my-vocabulary' ? (
        <Notebook />
      ) : (
        <DeckLibrary key="all" />
      )}
    </div>
  )
}
